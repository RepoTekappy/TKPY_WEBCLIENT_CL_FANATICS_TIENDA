//***V.3.1*** TEKAPPY - LOG DE EVENTOS: VENTA (POS), NUEVA RECEPCION/DEVOLUCION Y TRANSFERENCIAS (GUIAS)
//Transferencias (slips) se registran en logs/transferencias/AAAA-MM-DD/transferencia_<sid>.txt
//Recepciones/devoluciones (voucher) se registran en logs/recepciones/AAAA-MM-DD/recepcion_<sid>.txt
//Registra en un archivo por venta (logs/ventas/AAAA-MM-DD/venta_<sid>.txt):
//  - TODOS los clics: botones con hook de Prism (nombre del evento) y cualquier otro ng-click (texto del boton)
//  - Cambios de pantalla
//  - Documento: inicio, cambios de campos (tipo documento, cliente, sostener, etc.), finalizada, cancelada
//  - Items: añadido, removido y cualquier campo modificado (cantidad, precio, descuentos, vendedor, tipo...)
//  - Cupones: agregado / removido
//  - Pagos (tenders): agregado / modificado / anulado
//Expone window.TkpLogVenta.registrar(sid, accion, detalle) para que otros plugins escriban en el mismo log.
//
//IMPORTANTE: cargar este script ANTES que los demas plugins en customizations.html.
//Prism ejecuta los listeners en orden y, si un plugin anterior rechaza o no resuelve, los siguientes no corren.
//
//Nunca bloquea al POS: todo va en try/catch y los handlers siempre resuelven.

(function (window, angular) {
  "use strict";

  var URL_LOG = "/functions-arpis/LogVenta.php";

  //=========================================================
  // LOGGER GLOBAL
  //=========================================================
  var cola = Promise.resolve();

  var datosSesion = function () {
    try {
      var s = JSON.parse(sessionStorage.getItem("session")) || {};
      return {
        usuario: s.username || "",
        tienda: s.storenumber || s.store_number || "",
        workstation: s.workstationname || s.workstation_name || "",
      };
    } catch (e) {
      return { usuario: "", tienda: "", workstation: "" };
    }
  };

  //Contexto segun la pantalla actual: "recepcion" (store-ops/receiving) o "venta"
  function contextoActual() {
    try {
      var h = String(window.location.hash || "");
      if (/receiving/i.test(h)) return "recepcion";
      if (/transferslip/i.test(h)) return "transferencia";
      return "venta";
    } catch (e) {
      return "venta";
    }
  }
  //SID de la recepcion desde la URL (#/.../receiving/<accion>/<sid> o /receiving/existing/<accion>/<sid>)
  function sidRecepcionUrl() {
    try {
      var m = String(window.location.hash || "").match(/receiving\/(?:existing\/)?[^\/]+\/(\d{6,})/i);
      if (m) TkpLogVenta.sidRecepcion = m[1];
    } catch (e) {}
    return TkpLogVenta.sidRecepcion || "";
  }

  //SID de la transferencia desde la URL (#/.../transferslip/<modo>/<sid>)
  function sidTransferenciaUrl() {
    try {
      var m = String(window.location.hash || "").match(/transferslip\/[^\/]+\/(\d{6,})/i);
      if (m) TkpLogVenta.sidTransferencia = m[1];
    } catch (e) {}
    return TkpLogVenta.sidTransferencia || "";
  }

  var TkpLogVenta = {
    version: "3.1",
    sidActual: "",
    sidRecepcion: "",
    sidTransferencia: "",
    decoradorActivo: false,
    //Configuracion del log de procesos (llamadas que hace Prism y los plugins al servidor)
    config: {
      procesos: true,          //registrar llamadas al servidor
      procesosGet: false,      //registrar tambien las lecturas (GET) de Prism (mucho volumen)
      maxDetalle: 0,           //largo maximo del detalle de cada llamada (0 = completo, sin cortar)
    },
    //tipo: "venta" | "recepcion" (si no se indica, se deduce de la pantalla actual)
    registrar: function (documentSid, accion, detalle, tipo) {
      try {
        var ses = datosSesion();
        tipo = tipo || contextoActual();
        var sidPorDefecto = tipo === "recepcion" ? sidRecepcionUrl()
          : tipo === "transferencia" ? sidTransferenciaUrl() : TkpLogVenta.sidActual;
        var payload = {
          tipo: tipo,
          sid: String(documentSid || sidPorDefecto || ""),
          accion: accion,
          detalle: detalle || "",
          fecha_cliente: new Date().toISOString(),
          usuario: ses.usuario,
          tienda: ses.tienda,
          workstation: ses.workstation,
        };
        var cuerpo = JSON.stringify(payload);
        cola = cola
          .then(function () {
            return fetch(URL_LOG, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: cuerpo,
              //keepalive tiene limite de 64KB en el navegador; los mensajes grandes van sin keepalive
              keepalive: cuerpo.length < 60000,
            });
          })
          .catch(function (err) {
            console.log("LogVenta: no se pudo registrar", accion, err);
          });
      } catch (e) {
        console.log("LogVenta", e);
      }
    },
  };
  window.TkpLogVenta = TkpLogVenta;

  var NOMBRES_BOTON = {
    navPosTransactionNew: "Nuevo",
    navPosTransactionSave: "Guardar",
    navPosTransactionCancel: "Cancelar",
    navPosTransactionCopy: "Copiar",
    navPosTransactionHold: "Sostener",
    navPosTransactionUnHold: "Recuperar (des-sostener)",
    navPosTransactionPrint: "Imprimir",
    navPosTransactionOptions: "Opciones",
    navPosTransactionEdit: "Editar",
    navPosTenderUpdateOnly: "Actualizar (sin imprimir)",
    navPosTenderPrintUpdate: "Imprimir y actualizar",
    posTransactionTenderTransaction: "Pagar Transaccion",
    posTransactionCash: "Pago rapido Efectivo",
    posTransactionCreditCard: "Pago rapido Tarjeta",
    posTransactionRemoveItem: "Remover item",
    posTransactionRemoveCustomer: "Remover cliente",
    posItemTypeSale: "Tipo item: Venta",
    posItemTypeReturn: "Tipo item: Devolucion",
    posItemTypeOrder: "Tipo item: Reserva",
    posItemTypeSendSale: "Tipo item: Despacho",
    posItemQtyChange: "Cambiar cantidad",
    posItemDiscountChange: "Cambiar descuento item",
    posItemDetailOk: "Detalle item: OK",
    posItemDetailApply: "Detalle item: Aplicar",
    posItemDetailCancel: "Detalle item: Cancelar",
    posItemDetailDiscounts: "Detalle item: Descuentos",
    posItemDetailPrice: "Detalle item: Precio",
    posItemDetailAssociate: "Detalle item: Vendedor",
    posAddCoupon: "Agregar cupon",
    posNewCustomer: "Nuevo cliente",
    posOptionsCustomerLookup: "Buscar cliente",
    posOptionsTransactionLookup: "Buscar transaccion",
    posOptionsPendingTransactions: "Transacciones pendientes",
    posItemReturnReturnToDocument: "Devolucion: pasar al documento",
    posTenderTake: "Tomar pago",
    posTenderGive: "Dar vuelto",
    posTenderVoidPayment: "Anular pago",
    posTenderVoidChange: "Anular vuelto",
    posFlagOptionSave: "Tipo documento: Guardar",
    posFlagOptionCancel: "Tipo documento: Cancelar",
    //Recepcion / devolucion
    recvUpdateOnly: "Recepcion: Actualizar",
    recvPrintUpdate: "Recepcion: Imprimir y actualizar",
    generateVoucherFromAsn: "Recepcion: Generar desde ASN",
    referencePoSelection: "Recepcion: Seleccionar Orden de Compra",
    advLookupButton: "Recepcion: Busqueda avanzada de items",
    voucherItemSelectionThisItem: "Recepcion: Seleccionar item",
    VoucherVendorInvoiceEdit: "Recepcion: Editar factura proveedor",
    VoucherVendorInvoiceDeactivate: "Recepcion: Desactivar factura proveedor",
    VoucherVendorInvoiceUnassign: "Recepcion: Desasignar factura proveedor",
    //Transferencias (guias)
    TransferSlipNew: "Transferencia: Nueva",
    TransferSlipLookup: "Transferencia: Buscar",
    slipUpdateOnly: "Transferencia: Actualizar",
    slipPrintUpdate: "Transferencia: Imprimir y actualizar",
    slipItemDetailOk: "Transferencia: Detalle item OK",
    slipItemDetailCancel: "Transferencia: Detalle item Cancelar",
    slipSaveComment: "Transferencia: Guardar comentario",
    slipCancelComment: "Transferencia: Cancelar comentario",
    slipReverseOkBtn: "Transferencia: Reversar",
  };

  //Texto visible del elemento clickeado (para ng-click sin nombre de evento)
  var textoClick = function (args) {
    try {
      var ev = args && args[1] && args[1].$event;
      var el = ev && ev.target;
      if (!el) return "";
      var boton = el.closest ? el.closest("button,a,[ng-click],[role=button]") || el : el;
      var txt = (boton.innerText || boton.value || boton.getAttribute("title") || boton.id || "").trim();
      return txt.replace(/\s+/g, " ").substring(0, 80);
    } catch (e) {
      return "";
    }
  };

  //Botones vigilados con hooks propios (no dependen de customizations.js):
  //  - hook "before" (corre PRIMERO porque este script carga primero): registra el clic y los montos
  //  - hook "after"  (Prism solo lo ejecuta si TODAS las validaciones pasaron y la accion se ejecuto): AVANZO
  //  - si el "after" no llega en N segundos: NO AVANZO
  var BOTONES_VIGILADOS = {
    posTransactionTenderTransaction: { montos: true },
    posTransactionCash: { montos: true },
    posTransactionCreditCard: { montos: true },
    posTransactionCentralGiftCard: { montos: true },
    posTransactionGiftCertificate: { montos: true },
    navPosTenderPrintUpdate: { montos: true, digitado: true },
    navPosTenderUpdateOnly: { montos: true, digitado: true },
    posTenderTake: { montos: true, digitado: true },
    posTenderGive: { montos: true, digitado: true },
    posTenderVoidPayment: { montos: true },
    posTenderVoidChange: { montos: true },
    navPosTransactionCancel: {},
    navPosTransactionHold: {},
    recvUpdateOnly: { recepcion: true },
    recvPrintUpdate: { recepcion: true },
    slipUpdateOnly: { transferencia: true },
    slipPrintUpdate: { transferencia: true },
  };
  var SEGUNDOS_ESPERA_RESULTADO = 60;
  var esperando = {}; //nombreEvento -> {inicio, ok}

  //SID del documento: el ultimo conocido o el de la URL (#/register/pos/docs/<sid>/...)
  //Totales y detalle de la recepcion/devolucion que esta en pantalla (SharedData.receiving.voucher)
  var registrarTotalesRecepcion = function ($injector, titulo) {
    try {
      if (!$injector || !$injector.has("SharedData")) return;
      var sd = $injector.get("SharedData");
      var v = sd && sd.receiving && sd.receiving.voucher;
      if (!v || !v.info) return;
      var i = v.info;
      var n = function (x) { return x === undefined || x === null || x === "" ? "-" : x; };
      if (i.sid) TkpLogVenta.sidRecepcion = i.sid;
      var tipoVou = i.voutype == 1 ? "Devolucion" : i.voutype == 0 ? "Recepcion" : n(i.voutype);
      TkpLogVenta.registrar(i.sid, "MONTOS",
        titulo + " | tipo " + tipoVou + " | nro " + n(i.vouno) + " | estado " + n(i.status) +
        " | sostenido " + n(i.held) + " | proveedor " + n(i.vendname || i.vendorname || i.vendor_code || i.vendsid) +
        " | OC " + n(i.pono) + " | ASN " + n(i.asnno) + " | guia/tracking " + n(i.trackingno) +
        " | tienda " + n(i.storename) + " | lineas " + n(i.lineitems) + " | cant total " + n(i.totalqty) +
        " | subtotal " + n(i.vousubtotal) + " | total " + n(i.voutotal), "recepcion");
      (v.recvitem || []).forEach(function (it, idx) {
        TkpLogVenta.registrar(i.sid, "DETALLE",
          "linea " + n(it.itempos || it.item_pos || idx + 1) + " | ALU " + n(it.alu) + " | UPC " + n(it.upc) +
          " | " + (it.description1 || "") + " | cant " + n(it.qty) + " | cant OC " + n(it.ordqty) +
          " | precio " + n(it.price) + " | costo " + n(it.cost), "recepcion");
      });
    } catch (e) {
      console.log("LogVenta", e);
    }
  };

  //Totales y detalle de la transferencia en pantalla (servicio TransferSlip: .slip e .Items)
  var registrarTotalesTransferencia = function ($injector, titulo) {
    try {
      if (!$injector || !$injector.has("TransferSlip")) return;
      var ts = $injector.get("TransferSlip");
      var sl = ts && ts.slip;
      if (!sl || !sl.sid) return;
      var n = function (x) { return x === undefined || x === null || x === "" ? "-" : x; };
      TkpLogVenta.sidTransferencia = sl.sid;
      TkpLogVenta.registrar(sl.sid, "MONTOS",
        titulo + " | nro " + n(sl.slipno) + " | estado " + n(sl.status) + " | sostenido " + n(sl.held) +
        " | origen " + n(ts.outStoreName || sl.outstoresid) + " | destino " + n(ts.inStoreName || sl.instoresid) +
        " | guia/tracking " + n(sl.trackingno) + " | orden transferencia " + n(sl.tono) +
        " | transportista " + n(sl.carriername) + " | lineas " + n(sl.lineitems) +
        " | cant total " + n(sl.totaltransferqty) + " | total precio " + n(sl.docpricetotal) +
        " | total costo " + n(sl.doccosttotal), "transferencia");
      (ts.Items || []).forEach(function (it, idx) {
        TkpLogVenta.registrar(sl.sid, "DETALLE",
          "linea " + n(it.itempos || it.item_pos || idx + 1) + " | ALU " + n(it.alu) + " | UPC " + n(it.upc) +
          " | " + (it.description1 || "") + " | cant " + n(it.qty) + " | precio " + n(it.price) +
          " | costo " + n(it.cost), "transferencia");
      });
    } catch (e) {
      console.log("LogVenta", e);
    }
  };

  var sidDocumento = function () {
    try {
      var m = String(window.location.hash || "").match(/\/docs\/(\d{6,})/);
      if (m) TkpLogVenta.sidActual = m[1];
    } catch (e) {}
    return TkpLogVenta.sidActual || "";
  };

  //Lee el documento directo desde la REST de Prism (no depende de la pantalla) y registra
  //totales, detalle de items y pagos. Devuelve una promesa; nunca falla.
  var registrarTotalesDocumento = function (titulo, extra) {
    var sid = sidDocumento();
    if (!sid) return Promise.resolve();
    var url = "/v1/rest/document/" + sid +
      "?cols=sid,document_number,status,transaction_total_amt,transaction_subtotal,sale_subtotal," +
      "sale_total_tax_amt,total_discount_amt,taken_amt,given_amt,due_amt,sold_qty,pos_flag1,bt_cuid," +
      "item.item_pos,item.alu,item.item_description1,item.quantity,item.price,item.original_price," +
      "item.discount_perc,item.discount_amt,item.item_type,item.note5," +
      "tender.tender_name,tender.taken,tender.given";
    return fetch(url, {
      method: "GET",
      credentials: "same-origin",
      headers: {
        Accept: "application/json, text/plain, */*",
        "Auth-Session": sessionStorage.getItem("PRISMAUTH") || "",
      },
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var doc = angular.isArray(data) ? data[0] : (data && data.data ? data.data[0] : data);
        if (!doc) return;
        var n = function (v) { return v === undefined || v === null || v === "" ? "-" : v; };
        TkpLogVenta.registrar(sid, "MONTOS",
          titulo + " | total documento " + n(doc.transaction_total_amt) +
          " | subtotal " + n(doc.transaction_subtotal != null ? doc.transaction_subtotal : doc.sale_subtotal) +
          " | impuesto " + n(doc.sale_total_tax_amt) +
          " | descuento total " + n(doc.total_discount_amt) +
          " | monto tomado " + n(doc.taken_amt) + " | monto dado " + n(doc.given_amt) +
          " | saldo por pagar " + n(doc.due_amt) + " | cant. vendida " + n(doc.sold_qty) +
          " | tipo doc " + n(doc.pos_flag1) + (extra ? " | " + extra : ""));
        var items = doc.items || doc.item || [];
        items.forEach(function (it) {
          TkpLogVenta.registrar(sid, "DETALLE",
            "linea " + n(it.item_pos) + " | ALU " + n(it.alu) + " | " + (it.item_description1 || "") +
            " | tipo " + ({ 1: "Venta", 2: "Devolucion", 3: "Reserva/Orden" }[it.item_type] || n(it.item_type)) +
            " | cant " + n(it.quantity) + " | precio lista " + n(it.original_price) +
            " | precio " + n(it.price) + " | % desc " + n(it.discount_perc) +
            " | $ desc " + n(it.discount_amt) + (it.note5 ? " | cupon func " + it.note5 : ""));
        });
        var pagos = doc.tenders || doc.tender || [];
        if (pagos.length) {
          TkpLogVenta.registrar(sid, "DETALLE", "pagos: " + pagos.map(function (t) {
            return n(t.tender_name) + " tomado " + n(t.taken) + " dado " + n(t.given);
          }).join(" ; "));
        }
      })
      .catch(function (err) {
        TkpLogVenta.registrar(sid, "MONTOS", titulo + " | no se pudo leer el documento: " + err);
      });
  };

  //Monto digitado en Tomar/Dar (solo existe en la pantalla de pago)
  var montoDigitado = function ($injector) {
    try {
      var scope = $injector.has("ExternalDataService") ? $injector.get("ExternalDataService").scope : null;
      if (scope && !angular.isArray(scope) && scope.tender && scope.tender.amount !== undefined) {
        return "monto digitado " + scope.tender.amount + " (" + (scope.tender.mode || "-") + ", " +
          (scope.tender.tenderType || "-") + ")";
      }
    } catch (e) {}
    return "";
  };

  //=========================================================
  // PROCESOS: llamadas al servidor que hace Prism y los plugins ($http)
  //=========================================================
  var CLAVES_SENSIBLES = /^(session|token|access_token|password|pwd|auth|auth-session|prismauth|clave)$/i;

  var limpiarDatos = function (obj, nivel) {
    nivel = nivel || 0;
    if (obj === null || obj === undefined) return obj;
    if (typeof obj === "string") {
      //solo se interpretan strings que son JSON de objetos/arreglos (evita perder precision en SIDs numericos)
      var limpio = obj.replace(/^\uFEFF/, "").trim(); //algunos PHP responden con BOM
      if (/^[\[{]/.test(limpio)) {
        try { return limpiarDatos(JSON.parse(limpio), nivel); } catch (e) { return obj; }
      }
      return obj;
    }
    if (typeof obj !== "object" || nivel > 10) return obj;
    if (angular.isArray(obj)) return obj.map(function (x) { return limpiarDatos(x, nivel + 1); });
    var r = {};
    Object.keys(obj).forEach(function (k) {
      if (k === "dirty" || k === "params" || k === "headers" || k === "link" || k === "hrefs") return;
      r[k] = CLAVES_SENSIBLES.test(k) ? "***" : limpiarDatos(obj[k], nivel + 1);
    });
    return r;
  };

  var resumenDatos = function (datos) {
    try {
      if (datos === undefined || datos === null || datos === "") return "";
      var txt = JSON.stringify(limpiarDatos(datos));
      var max = TkpLogVenta.config.maxDetalle;
      return max > 0 && txt.length > max ? txt.substring(0, max) + "..." : txt;
    } catch (e) {
      return "";
    }
  };

  //Nombre legible del proceso a partir de la URL
  var nombreProceso = function (metodo, url) {
    var u = String(url || "");
    var api = u.match(/\/(api-[a-z0-9-]+|functions-[a-z0-9-]+)\/[^?]*\?url=([A-Za-z0-9_]+)/i);
    if (api) return "PLUGIN " + api[1] + " -> " + api[2];
    var rest = u.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
    rest = rest.replace(/\/document\/\d{6,}/, "/document/{doc}").replace(/\/receiving\/\d{6,}/, "/receiving/{vou}")
      .replace(/\/transferslip\/\d{6,}/, "/transferslip/{slip}");
    return "PRISM " + metodo + " " + rest;
  };

  var sidDeUrl = function (url) {
    var m = String(url || "").match(/\/(?:document|receiving|transferslip)\/(\d{6,})/);
    return m ? m[1] : null;
  };
  var tipoDeUrl = function (url) {
    var u = String(url || "");
    if (/\/receiving|recvitem|recvfee|recvcomment|recvterm|recvpackage/i.test(u)) return "recepcion";
    if (/\/transferslip|slipitem|slipfee|slipcomment/i.test(u)) return "transferencia";
    return contextoActual();
  };

  var sidDeParams = function (p) {
    try {
      if (!p) return null;
      if (typeof p === "string") {
        var m = p.match(/"(?:sid|doc_sid|document_sid)"\s*:\s*"?(\d{6,})/);
        return m ? m[1] : null;
      }
      if (p.sid || p.doc_sid || p.document_sid) return String(p.sid || p.doc_sid || p.document_sid);
      if (p.json) return sidDeParams(typeof p.json === "string" ? p.json : JSON.stringify(p.json));
    } catch (e) {}
    return null;
  };

  var debeRegistrar = function (config) {
    try {
      if (!TkpLogVenta.config.procesos || !config || !config.url) return false;
      var url = String(config.url);
      if (/LogVenta\.php/i.test(url)) return false;
      if (/\.(htm|html|json|js|css|png|svg|woff2?)(\?|$)/i.test(url) && !/\/v1\/|\/v2\/|\/api-|functions-/i.test(url)) return false;
      var esPlugin = /\/(api-|functions-)/i.test(url);
      var esPrism = /\/v1\/rest\/|\/v2\/rest\/|\/api\/backoffice|\/v1\/rpc|\/v2\/rpc/i.test(url);
      if (!esPlugin && !esPrism) return false;
      var metodo = String(config.method || "GET").toUpperCase();
      if (metodo === "GET" && !esPlugin && !TkpLogVenta.config.procesosGet) return false;
      return true;
    } catch (e) {
      return false;
    }
  };

  var interceptorProcesos = [
    "$q",
    function ($q) {
      var alResponder = function (resp, error) {
        try {
          var cfg = resp && resp.config;
          if (!cfg || !cfg.__tkpLog) return;
          var info = cfg.__tkpLog;
          var ms = Date.now() - info.inicio;
          var detalle = info.nombre + " | HTTP " + (resp.status === -1 ? "sin respuesta" : resp.status) + " | " + ms + " ms";
          if (error) {
            var d = resp.data;
            var msg = (d && d[0] && (d[0].errormsg || d[0].msg)) || (d && (d.msg || d.errormsg)) || "";
            detalle += " | ERROR " + resumenDatos(msg || d);
          } else {
            var datos = resp.data;
            var doc = angular.isArray(datos) ? datos[0] : datos;
            //Si Prism devuelve el documento, se registra el total resultante del proceso
            if (doc && typeof doc === "object" && doc.transaction_total_amt !== undefined) {
              detalle += " | total doc " + doc.transaction_total_amt +
                (doc.due_amt !== undefined ? " | saldo " + doc.due_amt : "");
            } else if (info.esPlugin) {
              detalle += " | respuesta " + resumenDatos(datos);
            }
          }
          TkpLogVenta.registrar(info.sid, error ? "PROCESO_ERR" : "PROCESO_OK", detalle, info.tipo);
        } catch (e) {
          console.log("LogVenta", e);
        }
      };

      return {
        request: function (config) {
          try {
            if (debeRegistrar(config)) {
              var metodo = String(config.method || "GET").toUpperCase();
              var esPlugin = /\/(api-|functions-)/i.test(config.url);
              var nombre = nombreProceso(metodo, config.url);
              var sid = sidDeUrl(config.url) || sidDeParams(config.params) || sidDeParams(config.data) || null;
              var tipoLog = tipoDeUrl(config.url);
              config.__tkpLog = { inicio: Date.now(), nombre: nombre, sid: sid, esPlugin: esPlugin, tipo: tipoLog };
              var datos = config.data !== undefined ? config.data : (esPlugin ? config.params : undefined);
              var resumen = resumenDatos(datos);
              TkpLogVenta.registrar(sid, "PROCESO", nombre + (resumen ? " | datos " + resumen : ""), tipoLog);
            }
          } catch (e) {
            console.log("LogVenta", e);
          }
          return config;
        },
        response: function (resp) {
          alResponder(resp, false);
          return resp;
        },
        responseError: function (resp) {
          alResponder(resp, true);
          return $q.reject(resp);
        },
      };
    },
  ];

  //=========================================================
  // MODULO ANGULAR: clics, resultado de botones, montos, mensajes y pantallas
  //=========================================================
  angular
    .module("tekappyPlugins.logVenta", [
      "prismApp.common.services.ButtonHooksEventDispatcher",
    ])
    .config([
      "$provide",
      "$httpProvider",
      function ($provide, $httpProvider) {
        //Procesos: todas las llamadas $http de Prism y de los plugins
        $httpProvider.interceptors.push(interceptorProcesos);

        //Prism envia por aqui los botones con hook (directiva buttonHook) y TODOS los ng-click.
        //Flujo de Prism: hooks "before" de los plugins -> accion del boton -> hooks "after".
        //Si un hook "before" rechaza (ej. validacion de cupones), la accion NO se ejecuta.
        $provide.decorator("ButtonHooksEventDispatcher", [
          "$delegate",
          function ($delegate) {
            var dispatchOriginal = $delegate.dispatch;
            $delegate.dispatch = function (nombreEvento, fn, args) {
              try {
                TkpLogVenta.decoradorActivo = true;
                //Los botones vigilados ya se registran en su hook "before" (con montos)
                if (!(nombreEvento && BOTONES_VIGILADOS[nombreEvento])) {
                  var texto = textoClick(args);
                  var nombre = NOMBRES_BOTON[nombreEvento] || texto || "";
                  var detalle = nombreEvento ? nombre + " (" + nombreEvento + ")" : texto;
                  if (detalle) TkpLogVenta.registrar(null, "CLICK", "usuario presiono " + detalle);
                }
              } catch (e) {
                console.log("LogVenta", e);
              }
              return dispatchOriginal.apply($delegate, arguments);
            };
            return $delegate;
          },
        ]);
      },
    ])
    .run([
      "$rootScope",
      "$injector",
      function ($rootScope, $injector) {
        TkpLogVenta.moduloActivo = true;
        //Cambios de pantalla (al entrar a la pantalla de pago se registran los montos)
        $rootScope.$on("$stateChangeSuccess", function (ev, toState, toParams, fromState) {
          try {
            var sid = (toParams && (toParams.document_sid || toParams.sid)) || null;
            var destino = (toState && toState.name) || "-";
            var origen = (fromState && fromState.name) || "-";
            var linea = "pantalla " + origen + " -> " + destino;
            if (/receiving/i.test(destino)) {
              //Recepcion / devolucion
              if (sid) TkpLogVenta.sidRecepcion = sid;
              TkpLogVenta.registrar(sid, "PANTALLA", linea, "recepcion");
              setTimeout(function () {
                registrarTotalesRecepcion($injector, "recepcion cargada en pantalla");
              }, 2500);
              return;
            }
            if (/^store-ops\.transfers/i.test(destino)) {
              //Transferencias (guias)
              if (sid) TkpLogVenta.sidTransferencia = sid;
              TkpLogVenta.registrar(sid, "PANTALLA", linea, "transferencia");
              setTimeout(function () {
                registrarTotalesTransferencia($injector, "transferencia cargada en pantalla");
              }, 2500);
              return;
            }
            if (/receiving/i.test(origen)) {
              TkpLogVenta.registrar(null, "PANTALLA", linea + " (sale de recepcion)", "recepcion");
            }
            if (/^store-ops\.transfers/i.test(origen)) {
              TkpLogVenta.registrar(null, "PANTALLA", linea + " (sale de transferencia)", "transferencia");
            }
            if (sid) TkpLogVenta.sidActual = sid;
            TkpLogVenta.registrar(sid, "PANTALLA", linea);
            if (/tender/i.test(destino)) {
              //se espera a que Prism termine de guardar/recalcular el documento
              setTimeout(function () {
                registrarTotalesDocumento("pantalla de pago cargada");
              }, 1500);
            }
          } catch (e) {
            console.log("LogVenta", e);
          }
        });

        //Mensajes que ve el cajero (Toast): explican por que un boton no avanzo
        var envolverMensajes = function (servicio, metodos, tipoLog) {
          try {
            if (!$injector.has(servicio)) return;
            var s = $injector.get(servicio);
            metodos.forEach(function (m) {
              if (!angular.isFunction(s[m])) return;
              var original = s[m];
              s[m] = function (titulo, mensaje) {
                try {
                  TkpLogVenta.registrar(null, tipoLog,
                    m.toUpperCase() + ": " + String(titulo || "") + " - " + String(mensaje || ""));
                } catch (e) {}
                return original.apply(this, arguments);
              };
            });
          } catch (e) {
            console.log("LogVenta", e);
          }
        };
        envolverMensajes("Toast", ["Error", "Warning", "Success", "Info"], "MENSAJE");

        //Popups de los plugins (alertService.showModal) - ej. errores de cupones
        try {
          if ($injector.has("alertService")) {
            var alertService = $injector.get("alertService");
            if (angular.isFunction(alertService.showModal)) {
              var showOriginal = alertService.showModal;
              alertService.showModal = function (defaults, opciones) {
                try {
                  opciones = opciones || {};
                  TkpLogVenta.registrar(null, "MENSAJE", "POPUP: " + String(opciones.headerText || "") +
                    " - " + String(opciones.bodyText1 || "") + " " + String(opciones.bodyText2 || ""));
                } catch (e) {}
                return showOriginal.apply(this, arguments);
              };
            }
          }
        } catch (e) {
          console.log("LogVenta", e);
        }
      },
    ]);

  //=========================================================
  // EVENTOS DEL MODELO
  //=========================================================
  var LogVentaListener = [
    "ModelEvent",
    function (ModelEvent) {
      var registrar = TkpLogVenta.registrar;
      var pendientes = {}; //cambios capturados en onBeforeSave, se escriben en onAfterSave
      var docsVistos = {};
      var docsFinalizados = {};
      var datosItems = {}; //para tener datos del item al removerlo

      var ok = function ($q) {
        var d = $q.defer();
        d.resolve();
        return d.promise;
      };
      var seguro = function (fn) {
        return function ($q, obj) {
          try {
            fn(obj || {});
          } catch (e) {
            console.log("LogVenta", e);
          }
          return ok($q);
        };
      };
      var val = function (v) {
        if (v === undefined || v === null || v === "") return "-";
        if (typeof v === "object") {
          try { return JSON.stringify(v); } catch (e) { return "[obj]"; }
        }
        return v;
      };
      var TIPO_ITEM = { 1: "Venta", 2: "Devolucion", 3: "Reserva/Orden" };

      //Nombres legibles; los campos que no esten aqui se registran con su nombre tecnico
      var ETIQUETAS = {
        quantity: "cantidad", price: "precio", item_type: "tipo item",
        qty: "cantidad", cost: "costo", slipno: "nro transferencia", instoresid: "tienda destino", outstoresid: "tienda origen", carriername: "transportista", ordqty: "cant. OC", held: "sostenido", voutype: "tipo voucher",
        vendsid: "proveedor", trackingno: "guia/tracking", pono: "orden de compra",
        discount_perc: "% descuento", discount_amt: "$ descuento",
        manual_disc_value: "valor desc. manual", manual_disc_type: "tipo desc. manual",
        manual_disc_reason: "razon desc. manual", employee1_sid: "vendedor",
        pos_flag1: "tipo documento", pos_flag2: "pos flag 2", pos_flag3: "pos flag 3",
        bt_cuid: "cliente", is_held: "sostenido", status: "estado",
        price_lvl: "nivel de precio", note5: "nota5 (cupon func.)",
        taken: "monto tomado", given: "monto dado", tender_type: "tipo pago",
      };
      //Campos tecnicos que no aportan al log
      var IGNORAR = {
        row_version: 1, modified_datetime: 1, modified_by: 1, created_datetime: 1,
        post_date: 1, link: 1, hrefs: 1, dirty: 1, params: 1, headers: 1, tenant_sid: 1,
        controller_sid: 1,
      };

      var descItem = function (it) {
        if (!it) return "";
        return (
          "linea " + val(it.item_pos) + " | ALU " + val(it.alu) + " | " +
          (it.item_description1 || it.description1 || "") +
          " | cant " + val(it.quantity) + " | precio " + val(it.price) +
          " | tipo " + (TIPO_ITEM[it.item_type] || val(it.item_type))
        );
      };

      var guardarDatosItem = function (it) {
        if (!it || !it.sid) return;
        datosItems[it.sid] = {
          item_pos: it.item_pos, alu: it.alu, quantity: it.quantity, price: it.price,
          item_type: it.item_type, document_sid: it.document_sid,
          item_description1: it.item_description1 || it.description1,
        };
      };

      //Lee los campos modificados usando "dirty" (Prism guarda ahi el valor original de cada campo cambiado)
      var leerCambios = function (obj) {
        var cambios = [];
        var dirty = obj && obj.dirty;
        if (!dirty) return cambios;
        Object.keys(dirty).forEach(function (campo) {
          if (IGNORAR[campo]) return;
          var antes = dirty[campo], ahora = obj[campo];
          if (antes == ahora) return;
          if (campo === "item_type") { antes = TIPO_ITEM[antes] || antes; ahora = TIPO_ITEM[ahora] || ahora; }
          cambios.push((ETIQUETAS[campo] || campo) + " " + val(antes) + " -> " + val(ahora));
        });
        return cambios;
      };

      var capturarAntes = function (obj) {
        if (obj && obj.sid) pendientes[obj.sid] = leerCambios(obj);
      };
      var tomarCambios = function (obj) {
        var c = (obj && obj.sid && pendientes[obj.sid]) || [];
        if (obj && obj.sid) delete pendientes[obj.sid];
        return c;
      };

      //---------------- DOCUMENTO ----------------
      ModelEvent.addListener("document", "onAfterInsert", seguro(function (doc) {
        TkpLogVenta.sidActual = doc.sid;
        docsVistos[doc.sid] = true;
        registrar(doc.sid, "INICIO", "iniciando venta id: " + doc.sid);
      }));

      ModelEvent.addListener("document", "onBeforeSave", seguro(capturarAntes));

      ModelEvent.addListener("document", "onAfterSave", seguro(function (doc) {
        TkpLogVenta.sidActual = doc.sid;
        if (!docsVistos[doc.sid]) {
          docsVistos[doc.sid] = true;
          registrar(doc.sid, "ABRE", "documento abierto/recuperado | nro " + val(doc.document_number) +
            " | tipo " + val(doc.pos_flag1));
        }
        var cambios = tomarCambios(doc);
        if (cambios.length) registrar(doc.sid, "DOCUMENTO", cambios.join(" ; "));
        if (doc.status == 4 && !docsFinalizados[doc.sid]) {
          docsFinalizados[doc.sid] = true;
          registrar(doc.sid, "FIN", "venta finalizada | nro documento " + val(doc.document_number) +
            " | folio " + val(doc.tracking_number || doc.fiscal_document_number) +
            " | total " + val(doc.transaction_total_amt));
        }
      }));

      ModelEvent.addListener("document", "onBeforeRemove", seguro(function (doc) {
        registrar(doc.sid, "CANCELA", "usuario cancelo/elimino la venta");
      }));

      //---------------- ITEMS ----------------
      ModelEvent.addListener("item", "onAfterInsert", seguro(function (item) {
        if (item.document_sid) TkpLogVenta.sidActual = item.document_sid;
        guardarDatosItem(item);
        registrar(item.document_sid, "ADD", "usuario añadio producto " + descItem(item));
      }));

      ModelEvent.addListener("item", "onBeforeSave", seguro(capturarAntes));

      ModelEvent.addListener("item", "onAfterSave", seguro(function (item) {
        var cambios = tomarCambios(item);
        var prev = datosItems[item.sid] || {};
        guardarDatosItem(item);
        if (cambios.length) {
          registrar(item.document_sid || prev.document_sid, "ITEM",
            "linea " + val(item.item_pos || prev.item_pos) + " | ALU " + val(item.alu || prev.alu) +
            " | " + cambios.join(" ; "));
        }
      }));

      ModelEvent.addListener("item", "onBeforeRemove", seguro(function (item) {
        var datos = item.alu ? item : datosItems[item.sid] || item;
        registrar(item.document_sid || datos.document_sid, "REMOVE", "usuario removio producto " + descItem(datos));
        delete datosItems[item.sid];
      }));

      //---------------- CUPONES (resource "coupon") ----------------
      ModelEvent.addListener("coupon", "onAfterInsert", seguro(function (cup) {
        registrar(cup.document_sid, "CUPON", "cupon agregado: " + val(cup.coupon_code));
      }));
      ModelEvent.addListener("coupon", "onBeforeRemove", seguro(function (cup) {
        registrar(cup.document_sid, "CUPON", "cupon removido: " + val(cup.coupon_code));
      }));

      //---------------- PAGOS ----------------
      ModelEvent.addListener("tender", "onAfterInsert", seguro(function (t) {
        registrar(t.document_sid, "PAGO", "pago agregado: " + val(t.tender_name) +
          " | tomado " + val(t.taken) + " | dado " + val(t.given));
      }));
      ModelEvent.addListener("tender", "onBeforeSave", seguro(capturarAntes));
      ModelEvent.addListener("tender", "onAfterSave", seguro(function (t) {
        var cambios = tomarCambios(t);
        if (cambios.length) registrar(t.document_sid, "PAGO", "pago modificado " + val(t.tender_name) + " | " + cambios.join(" ; "));
      }));
      ModelEvent.addListener("tender", "onBeforeRemove", seguro(function (t) {
        registrar(t.document_sid, "PAGO", "pago anulado: " + val(t.tender_name) +
          " | tomado " + val(t.taken) + " | dado " + val(t.given));
      }));

      //=========================================================
      // RECEPCION / DEVOLUCION (voucher): resource "receiving", "recvitem", "recvfee", "recvcomment"
      //=========================================================
      var REC = "recepcion";
      var recVistos = {};
      var datosRecItems = {};
      var tipoVou = function (v) { return v == 1 ? "Devolucion" : v == 0 ? "Recepcion" : val(v); };
      var sidVou = function (o) { return (o && (o.vousid || o.voucher_sid || o.receiving_sid)) || TkpLogVenta.sidRecepcion || null; };
      var descRecItem = function (it) {
        if (!it) return "";
        return "linea " + val(it.itempos || it.item_pos) + " | ALU " + val(it.alu) + " | UPC " + val(it.upc) +
          " | " + (it.description1 || "") + " | cant " + val(it.qty) + " | precio " + val(it.price) +
          " | costo " + val(it.cost);
      };
      var guardarRecItem = function (it) {
        if (!it || !it.sid) return;
        datosRecItems[it.sid] = { itempos: it.itempos || it.item_pos, alu: it.alu, upc: it.upc,
          description1: it.description1, qty: it.qty, price: it.price, cost: it.cost, vousid: it.vousid };
      };

      ModelEvent.addListener("receiving", "onAfterInsert", seguro(function (v) {
        if (v.sid) TkpLogVenta.sidRecepcion = v.sid;
        recVistos[v.sid] = true;
        registrar(v.sid, "INICIO", "iniciando " + tipoVou(v.voutype) + " id: " + v.sid, REC);
      }));
      ModelEvent.addListener("receiving", "onBeforeSave", seguro(capturarAntes));
      ModelEvent.addListener("receiving", "onAfterSave", seguro(function (v) {
        if (v.sid) TkpLogVenta.sidRecepcion = v.sid;
        if (!recVistos[v.sid]) {
          recVistos[v.sid] = true;
          registrar(v.sid, "ABRE", tipoVou(v.voutype) + " abierta | nro " + val(v.vouno) + " | estado " + val(v.status), REC);
        }
        var cambios = tomarCambios(v);
        if (cambios.length) registrar(v.sid, "DOCUMENTO", cambios.join(" ; "), REC);
      }));
      ModelEvent.addListener("receiving", "onBeforeRemove", seguro(function (v) {
        registrar(v.sid, "CANCELA", "usuario elimino/cancelo la " + tipoVou(v.voutype), REC);
      }));

      ModelEvent.addListener("recvitem", "onAfterInsert", seguro(function (it) {
        guardarRecItem(it);
        registrar(sidVou(it), "ADD", "usuario añadio item " + descRecItem(it), REC);
      }));
      ModelEvent.addListener("recvitem", "onBeforeSave", seguro(capturarAntes));
      ModelEvent.addListener("recvitem", "onAfterSave", seguro(function (it) {
        var cambios = tomarCambios(it);
        var prev = datosRecItems[it.sid] || {};
        guardarRecItem(it);
        if (cambios.length) {
          registrar(sidVou(it) || prev.vousid, "ITEM", "linea " + val(it.itempos || prev.itempos) +
            " | ALU " + val(it.alu || prev.alu) + " | " + cambios.join(" ; "), REC);
        }
      }));
      ModelEvent.addListener("recvitem", "onBeforeRemove", seguro(function (it) {
        var datos = it.alu ? it : datosRecItems[it.sid] || it;
        registrar(sidVou(it) || datos.vousid, "REMOVE", "usuario removio item " + descRecItem(datos), REC);
        delete datosRecItems[it.sid];
      }));

      ["recvfee", "recvcomment"].forEach(function (res) {
        var etiqueta = res === "recvfee" ? "cargo/fee" : "comentario";
        ModelEvent.addListener(res, "onAfterInsert", seguro(function (o) {
          registrar(sidVou(o), "DOCUMENTO", etiqueta + " agregado: " + resumenDatos(o), REC);
        }));
        ModelEvent.addListener(res, "onBeforeRemove", seguro(function (o) {
          registrar(sidVou(o), "DOCUMENTO", etiqueta + " eliminado: " + resumenDatos(o), REC);
        }));
      });

      //=========================================================
      // TRANSFERENCIAS (guias): resource "transferslip", "slipitem", "slipfee", "slipcomment"
      //=========================================================
      var TRF = "transferencia";
      var trfVistos = {};
      var datosTrfItems = {};
      var sidSlip = function (o) { return (o && (o.slipsid || o.slip_sid)) || TkpLogVenta.sidTransferencia || null; };
      var descTrfItem = function (it) {
        if (!it) return "";
        return "linea " + val(it.itempos || it.item_pos) + " | ALU " + val(it.alu) + " | UPC " + val(it.upc) +
          " | " + (it.description1 || "") + " | cant " + val(it.qty) + " | precio " + val(it.price) +
          " | costo " + val(it.cost) + (it.itemsid ? " | itemsid " + it.itemsid : "");
      };
      var guardarTrfItem = function (it) {
        if (!it || !it.sid) return;
        datosTrfItems[it.sid] = { itempos: it.itempos || it.item_pos, alu: it.alu, upc: it.upc,
          description1: it.description1, qty: it.qty, price: it.price, cost: it.cost, slipsid: it.slipsid };
      };

      ModelEvent.addListener("transferslip", "onAfterInsert", seguro(function (sl) {
        if (sl.sid) TkpLogVenta.sidTransferencia = sl.sid;
        trfVistos[sl.sid] = true;
        registrar(sl.sid, "INICIO", "iniciando transferencia id: " + sl.sid, TRF);
      }));
      ModelEvent.addListener("transferslip", "onBeforeSave", seguro(capturarAntes));
      ModelEvent.addListener("transferslip", "onAfterSave", seguro(function (sl) {
        if (sl.sid) TkpLogVenta.sidTransferencia = sl.sid;
        if (!trfVistos[sl.sid]) {
          trfVistos[sl.sid] = true;
          registrar(sl.sid, "ABRE", "transferencia abierta | nro " + val(sl.slipno) + " | estado " + val(sl.status), TRF);
        }
        var cambios = tomarCambios(sl);
        if (cambios.length) registrar(sl.sid, "DOCUMENTO", cambios.join(" ; "), TRF);
      }));
      ModelEvent.addListener("transferslip", "onBeforeRemove", seguro(function (sl) {
        registrar(sl.sid, "CANCELA", "usuario elimino/cancelo la transferencia", TRF);
      }));

      ModelEvent.addListener("slipitem", "onAfterInsert", seguro(function (it) {
        guardarTrfItem(it);
        registrar(sidSlip(it), "ADD", "usuario añadio item " + descTrfItem(it), TRF);
      }));
      ModelEvent.addListener("slipitem", "onBeforeSave", seguro(capturarAntes));
      ModelEvent.addListener("slipitem", "onAfterSave", seguro(function (it) {
        var cambios = tomarCambios(it);
        var prev = datosTrfItems[it.sid] || {};
        guardarTrfItem(it);
        if (cambios.length) {
          registrar(sidSlip(it) || prev.slipsid, "ITEM", "linea " + val(it.itempos || prev.itempos) +
            " | ALU " + val(it.alu || prev.alu) + " | " + cambios.join(" ; "), TRF);
        }
      }));
      ModelEvent.addListener("slipitem", "onBeforeRemove", seguro(function (it) {
        var datos = it.alu ? it : datosTrfItems[it.sid] || it;
        registrar(sidSlip(it) || datos.slipsid, "REMOVE", "usuario removio item " + descTrfItem(datos), TRF);
        delete datosTrfItems[it.sid];
      }));

      ["slipfee", "slipcomment"].forEach(function (res) {
        var etiqueta = res === "slipfee" ? "cargo/fee" : "comentario";
        ModelEvent.addListener(res, "onAfterInsert", seguro(function (o) {
          registrar(sidSlip(o), "DOCUMENTO", etiqueta + " agregado: " + resumenDatos(o), TRF);
        }));
        ModelEvent.addListener(res, "onBeforeRemove", seguro(function (o) {
          registrar(sidSlip(o), "DOCUMENTO", etiqueta + " eliminado: " + resumenDatos(o), TRF);
        }));
      });
    },
  ];

  //=========================================================
  // HOOKS DE BOTONES: CLICK + MONTOS (before) y AVANZO / NO AVANZO (after)
  //=========================================================
  try {
    Object.keys(BOTONES_VIGILADOS).forEach(function (evento) {
      var conf = BOTONES_VIGILADOS[evento];
      var nombre = NOMBRES_BOTON[evento] || evento;

      ButtonHooksManager.addHandler("before_" + evento, [
        "$q", "$injector",
        function ($q, $injector) {
          try {
            sidDocumento();
            var digitado = conf.digitado ? montoDigitado($injector) : "";
            TkpLogVenta.registrar(null, "CLICK",
              "usuario presiono " + nombre + " (" + evento + ")" + (digitado ? " | " + digitado : ""));
            if (conf.montos) registrarTotalesDocumento("al presionar " + nombre, digitado);
            if (conf.recepcion) registrarTotalesRecepcion($injector, "al presionar " + nombre);
            if (conf.transferencia) registrarTotalesTransferencia($injector, "al presionar " + nombre);
            var marca = { inicio: Date.now(), ok: false };
            esperando[evento] = marca;
            setTimeout(function () {
              if (!marca.ok) {
                TkpLogVenta.registrar(null, "RESULTADO", nombre + ": NO AVANZO en " +
                  SEGUNDOS_ESPERA_RESULTADO + " seg (una validacion lo detuvo, ver MENSAJE anterior)");
              }
            }, SEGUNDOS_ESPERA_RESULTADO * 1000);
          } catch (e) {
            console.log("LogVenta", e);
          }
          return $q.when();
        },
      ]);

      ButtonHooksManager.addHandler("after_" + evento, [
        "$q", "$injector",
        function ($q, $injector) {
          try {
            var marca = esperando[evento];
            var seg = marca ? Math.round((Date.now() - marca.inicio) / 1000) : "?";
            if (marca) marca.ok = true;
            TkpLogVenta.registrar(null, "RESULTADO", nombre + ": AVANZO (validaciones OK, " + seg + " seg)");
            if (conf.recepcion) {
              setTimeout(function () { registrarTotalesRecepcion($injector, "despues de " + nombre); }, 1500);
            }
            if (conf.transferencia) {
              setTimeout(function () { registrarTotalesTransferencia($injector, "despues de " + nombre); }, 1500);
            }
            if (conf.montos && /^(navPosTender|posTender)/.test(evento)) {
              setTimeout(function () { registrarTotalesDocumento("despues de " + nombre); }, 1500);
            }
          } catch (e) {
            console.log("LogVenta", e);
          }
          return $q.when();
        },
      ]);
    });
  } catch (e) {
    console.log("LogVenta: no se pudieron registrar hooks de botones", e);
  }

  ConfigurationManager.addHandler(LogVentaListener);
  //Linea de diagnostico al cargar la pagina (queda en sin_documento.txt o en la venta activa)
  setTimeout(function () {
    try {
      TkpLogVenta.registrar(null, "PLUGIN", "log venta v" + TkpLogVenta.version + " cargado | modulo de clics: " +
        (TkpLogVenta.moduloActivo ? "OK" : "NO ACTIVO (revisar dependencia tekappyPlugins.logVenta en customizations.js)"));
    } catch (e) {}
  }, 8000);
})(window, angular);
