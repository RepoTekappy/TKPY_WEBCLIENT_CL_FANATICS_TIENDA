/**
 * TEKAPPY - Guarda de documentos de CAMBIO (venta + devolucion)  (v1.1) - Samsonite Chile WebClient 4.0
 * v1.2 (25-11-2026): manual_disc_value vacio ("") se trataba como 0 y bloqueaba cambios cuadrados
 *       ("CAMBIO con valor manual  (precio foto X)"). Prism usa ese campo como orden y lo deja vacio al
 *       aplicar el descuento; ahora vacio = sin valor manual. Mismo arreglo que Levi's (venta 799851114002568257).
 * v1.1: el motivo de la linea de cambio puede venir como "CAMBIO" o "CAMBIO-ROUND" (ControlRedondeo);
 *       al corregir se mantiene el motivo que tenia la linea. Mecanismo de Samsonite: ARPIS/CAMBIO/
 *       ControlDescuento.js (mismo ALU) + api-arpis getVerificaPrecios (copia el precio de la devolucion).
 * Caso que lo origino (Levi's Chile):
 * ---------------------------------------------------------------------------------------
 * PROBLEMA (venta 798037977004598707, folio 7304738, tienda 39, 07-11-2026):
 *   Cambio: linea 4 Devolucion ALU 194328837698 y linea 6 Venta del mismo ALU.
 *   - La devolucion entro con precio 0 (POST "price":0) y el cajero le puso precio manual 25.196.
 *   - Antes de eso se agrego la venta: DescuentoCambio.js le asigno descuento manual CAMBIO con
 *     manual_disc_value = precio de la devolucion EN ESE MOMENTO = 0.
 *   - getVerificaPrecios (SQL) dejo la venta en 25.196 en pantalla, pero el item seguia guardado
 *     con "precio manual 0". Al facturar/finalizar Prism recalculo el item con ese valor:
 *     la venta quedo en 0 (100% desc) y el documento se cerro descuadrado (total 0, lineas -25.196).
 *
 * QUE HACE (no cambia ninguna otra logica, solo REST de Prism, sin SQL):
 *   1) FOTO al presionar Pagar (solo documentos con articulos de venta Y devolucion):
 *      precio, cantidad y tipo de cada linea, total e impuesto. Solo si el documento esta cuadrado
 *      (total = ventas - devoluciones).
 *   2) ANTES de facturar ("Imprimir y actualizar" / "Actualizar"), corre PRIMERO (antes de ConfigFE /
 *      callDTEVyV):
 *        - Lee el documento. Si no es un cambio -> no hace nada.
 *        - Linea de venta con descuento CAMBIO cuyo precio cambio, o cuyo valor manual guardado
 *          (manual_disc_value) no es el precio de la foto (la "trampa" que la deja en 0 al finalizar)
 *          -> le aplica por REST el precio de la foto (manual_disc_value, tipo 0, motivo CAMBIO).
 *        - Cualquier otra linea distinta a la foto -> BLOQUEA.
 *        - Valida contra la foto: precios, cantidades, total, impuestos, total = ventas - devoluciones
 *          y valor manual de las lineas CAMBIO. Si algo no queda igual -> BLOQUEA (no se emite el DTE).
 *   3) Despues de finalizar: vuelve a leer el documento y deja en el log si quedo igual a la foto
 *      (solo informa).
 *
 *   Desactivar sin quitar el archivo: window.TkpGuardaCambio.activo = false
 *   Registra todo en el log de ventas (TkpLogVenta) con el prefijo [GuardaCambio], y en consola.
 */
(function () {
  "use strict";

  var VERSION = "1.2";
  var CLAVE = "TKP_GUARDA_CAMBIO";

  window.TkpGuardaCambio = window.TkpGuardaCambio || {};
  if (window.TkpGuardaCambio.activo === undefined) window.TkpGuardaCambio.activo = true;
  if (window.TkpGuardaCambio.tolMonto === undefined) window.TkpGuardaCambio.tolMonto = 1; // CLP
  window.TkpGuardaCambio.version = VERSION;
  var TOL = function () { return num(window.TkpGuardaCambio.tolMonto); };

  // ------------------------------------------------------------------ utilidades
  var log = function (sid, accion, detalle) {
    try { console.log("[GuardaCambio] " + accion + " | " + detalle); } catch (e) { }
    try {
      if (window.TkpLogVenta && typeof window.TkpLogVenta.registrar === "function") {
        window.TkpLogVenta.registrar(sid || "", accion, "[GuardaCambio] " + detalle);
      }
    } catch (e) { }
  };

  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  var difiere = function (a, b) { return Math.abs(num(a) - num(b)) > TOL(); };
  var tipoTxt = function (t) { return num(t) === 2 ? "Devolucion" : "Venta"; };

  var sidDocumento = function ($injector) {
    try {
      if ($injector.has("$stateParams")) {
        var sp = $injector.get("$stateParams");
        if (sp && sp.document_sid) return String(sp.document_sid);
      }
    } catch (e) { }
    try {
      var eds = $injector.has("ExternalDataService") ? $injector.get("ExternalDataService") : null;
      if (eds && eds.scope && eds.scope.document && eds.scope.document.sid) return String(eds.scope.document.sid);
    } catch (e) { }
    try {
      var dpd = $injector.has("DocumentPersistedData") ? $injector.get("DocumentPersistedData") : null;
      if (dpd && dpd.DocumentInformation && dpd.DocumentInformation.Sid) return String(dpd.DocumentInformation.Sid);
    } catch (e) { }
    var m = (window.location.hash || "").match(/docs\/(\d+)/);
    return m ? m[1] : "";
  };

  var headers = function () {
    return {
      Accept: "application/json, text/plain, */*",
      "Auth-Session": sessionStorage.getItem("PRISMAUTH") || ""
    };
  };

  var arr = function (data) {
    if (angular.isArray(data)) return data;
    if (data && angular.isArray(data.data)) return data.data;
    return data ? [data] : [];
  };

  var esMotivoCambio = function (m) { return String(m || "").toUpperCase().indexOf("CAMBIO") === 0; };
  var esLineaCambio = function (it) {
    return num(it.item_type) === 1 && (esMotivoCambio(it.manual_disc_reason) || esMotivoCambio(it.total_discount_reason));
  };

  // Lee cabecera + items directo de la REST (sin cache de pantalla)
  var COLS = "sid,status,tracking_number,transaction_total_amt,transaction_total_tax_amt,sale_total_tax_amt," +
    "item.sid,item.alu,item.item_type,item.quantity,item.price,item.original_price,item.tax_amount," +
    "item.manual_disc_value,item.manual_disc_type,item.manual_disc_reason,item.total_discount_reason,item.row_version";
  var leerDocumento = function ($http, sid) {
    return $http({ method: "GET", url: "/v1/rest/document/" + sid + "?cols=" + COLS, headers: headers() }).then(function (r) {
      var doc = arr(r.data)[0];
      if (!doc) throw "documento no encontrado";
      var items = doc.items || doc.item || [];
      var suma = 0, ventas = 0, devol = 0, unidades = 0;
      items.forEach(function (it) {
        var q = Math.abs(num(it.quantity)), monto = num(it.price) * q;
        unidades += Math.max(1, q);
        if (num(it.item_type) === 2) { devol++; suma -= monto; } else { ventas++; suma += monto; }
      });
      return {
        sid: String(doc.sid), status: num(doc.status), tracking: doc.tracking_number || "",
        total: num(doc.transaction_total_amt), iva: num(doc.transaction_total_tax_amt), ivaVenta: num(doc.sale_total_tax_amt),
        suma: Math.round(suma * 100) / 100, unidades: unidades,
        esCambio: ventas > 0 && devol > 0, items: items
      };
    });
  };

  // total = ventas - devoluciones (redondeo: hasta TOL por unidad)
  var cuadra = function (doc) {
    return Math.abs(doc.total - doc.suma) <= Math.max(TOL(), doc.unidades * TOL());
  };

  var fotoDe = function (doc, momento) {
    var items = {};
    doc.items.forEach(function (it) {
      items[it.sid] = {
        alu: it.alu, tipo: num(it.item_type), qty: num(it.quantity), price: num(it.price),
        cambio: esLineaCambio(it)
      };
    });
    return { sid: doc.sid, total: doc.total, iva: doc.iva, ivaVenta: doc.ivaVenta, items: items, momento: momento, fecha: new Date().toISOString() };
  };
  var guardarFoto = function (f) { try { sessionStorage.setItem(CLAVE, JSON.stringify(f)); } catch (e) { } };
  var leerFoto = function () { try { return JSON.parse(sessionStorage.getItem(CLAVE) || "null"); } catch (e) { return null; } };

  var resumen = function (doc) {
    return doc.items.map(function (it) {
      return tipoTxt(it.item_type) + " " + it.alu + " x" + num(it.quantity) + " $" + num(it.price) +
        (esLineaCambio(it) ? " (CAMBIO, valor manual " + it.manual_disc_value + ")" : "");
    }).join(" ; ");
  };

  // Lineas CAMBIO con el valor manual guardado distinto a su precio: Prism las recalcula con ese valor
  // v1.2: vacio/no numerico = sin valor manual (Prism lo limpia al aplicar el descuento). Solo es trampa un
  // valor numerico guardado distinto al precio (caso 07-11: valor 0).
  var tieneValorManual = function (v) {
    return v !== undefined && v !== null && String(v).trim() !== "" && !isNaN(parseFloat(v));
  };
  var trampas = function (doc, foto) {
    return doc.items.filter(function (it) {
      if (!esLineaCambio(it) || !tieneValorManual(it.manual_disc_value)) return false;
      var ref = foto && foto.items[it.sid] ? foto.items[it.sid].price : num(it.price);
      return num(it.manual_disc_type) === 0 && difiere(it.manual_disc_value, ref);
    });
  };

  // Diferencias del documento contra la foto (vacio = igual)
  var diferencias = function (doc, foto) {
    var dif = [];
    if (difiere(doc.total, foto.total)) dif.push("total " + foto.total + " -> " + doc.total);
    if (difiere(doc.iva, foto.iva)) dif.push("impuesto " + foto.iva + " -> " + doc.iva);
    if (difiere(doc.ivaVenta, foto.ivaVenta)) dif.push("impuesto venta " + foto.ivaVenta + " -> " + doc.ivaVenta);
    if (!cuadra(doc)) dif.push("total " + doc.total + " distinto a ventas - devoluciones " + doc.suma);
    var vistos = {};
    doc.items.forEach(function (it) {
      var f = foto.items[it.sid];
      vistos[it.sid] = 1;
      if (!f) { dif.push("linea nueva " + tipoTxt(it.item_type) + " " + it.alu); return; }
      if (f.tipo !== num(it.item_type)) dif.push(it.alu + " tipo " + tipoTxt(f.tipo) + " -> " + tipoTxt(it.item_type));
      if (difiere(f.qty, it.quantity)) dif.push(it.alu + " cantidad " + f.qty + " -> " + num(it.quantity));
      if (difiere(f.price, it.price)) dif.push(tipoTxt(it.item_type) + " " + it.alu + " precio " + f.price + " -> " + num(it.price));
    });
    Object.keys(foto.items).forEach(function (isid) { if (!vistos[isid]) dif.push("linea eliminada " + foto.items[isid].alu); });
    trampas(doc, foto).forEach(function (it) {
      dif.push("Venta " + it.alu + " CAMBIO con valor manual " + it.manual_disc_value + " (precio foto " + foto.items[it.sid].price + ")");
    });
    return dif;
  };

  // Registra un handler y lo deja PRIMERO en la lista (el dispatcher ejecuta los before_ en orden)
  var registrarPrimero = function (eventos, handler) {
    eventos.forEach(function (ev) {
      var lista = ButtonHooksManager[ev];
      if (!angular.isArray(lista)) { ButtonHooksManager.addHandler(ev, handler); return; }
      lista.unshift(handler);
    });
  };

  // ------------------------------------------------------------------ 1) FOTO al presionar Pagar
  var tomarFoto = ["$q", "$http", "$injector", function ($q, $http, $injector) {
    var deferred = $q.defer();
    if (!window.TkpGuardaCambio.activo) { deferred.resolve(); return deferred.promise; }
    var sid = sidDocumento($injector);
    if (!sid) { deferred.resolve(); return deferred.promise; }

    leerDocumento($http, sid).then(function (doc) {
      if (!doc.esCambio) return;
      if (!cuadra(doc)) {
        sessionStorage.removeItem(CLAVE);
        log(sid, "PROCESO", "foto NO tomada: el cambio ya esta descuadrado al pagar (total " + doc.total +
          " / ventas - devoluciones " + doc.suma + ") | " + resumen(doc));
        return;
      }
      var foto = fotoDe(doc, "Pagar");
      guardarFoto(foto);
      log(sid, "PROCESO", "foto del cambio tomada al Pagar | total " + doc.total + " | impuesto " + doc.iva +
        " | " + resumen(doc));
      var t = trampas(doc, foto);
      if (t.length) {
        log(sid, "PROCESO", "AVISO: linea(s) CAMBIO con valor manual distinto al precio (Prism la recalcularia al finalizar): " +
          t.map(function (it) { return it.alu + " precio " + num(it.price) + " / valor manual " + it.manual_disc_value; }).join(" ; ") +
          " -> se corrige antes de facturar");
      }
    }).catch(function (err) {
      log(sid, "PROCESO_ERR", "no se pudo tomar la foto: " + (err && err.status ? "HTTP " + err.status : err));
    }).finally(function () {
      deferred.resolve(); // nunca bloquea el Pagar
    });
    return deferred.promise;
  }];

  ButtonHooksManager.addHandler(
    ["before_posTransactionTenderTransaction", "before_posTransactionCash", "before_posTransactionCreditCard",
     "before_posTransactionCentralGiftCard", "before_posTransactionGiftCertificate"],
    tomarFoto
  );

  // ------------------------------------------------------------------ 2) VERIFICAR / REPARAR antes de facturar
  var verificarAntesDeFacturar = ["$q", "$http", "$injector", function ($q, $http, $injector) {
    var deferred = $q.defer();
    if (!window.TkpGuardaCambio.activo) { deferred.resolve(); return deferred.promise; }
    var sid = sidDocumento($injector);
    if (!sid) { deferred.resolve(); return deferred.promise; }

    var toast = $injector.has("Toast") ? $injector.get("Toast") : null;
    var bloquear = function (motivo) {
      log(sid, "MENSAJE", "FACTURACION BLOQUEADA: " + motivo);
      try {
        if (toast) toast.Error("Cambio descuadrado",
          "La boleta NO se emitio porque los precios del cambio no cuadran. Presione Regresar, elimine la linea de " +
          "venta del cambio, verifique el precio de la devolucion y vuelva a ingresar el producto. " +
          "Detalle: " + motivo, null, null, null, true);
      } catch (e) { }
      deferred.reject();
    };

    leerDocumento($http, sid).then(function (doc) {
      if (!doc.esCambio || doc.status === 4) { deferred.resolve(); return; }

      // Documento ya facturado (reimpresion): no se modifica, solo se informa
      if (doc.tracking) {
        log(sid, "PROCESO", "documento con DTE " + doc.tracking + " (reimpresion): no se modifica | cuadra " + cuadra(doc) + " | " + resumen(doc));
        deferred.resolve();
        return;
      }

      var foto = leerFoto();
      if (!foto || foto.sid !== sid) {
        if (!cuadra(doc)) {
          bloquear("cambio descuadrado y sin foto previa: total " + doc.total + " / ventas - devoluciones " + doc.suma);
          return;
        }
        foto = fotoDe(doc, "Facturar");
        guardarFoto(foto);
        log(sid, "PROCESO", "foto tomada al facturar (no paso por Pagar) | total " + doc.total + " | " + resumen(doc));
      }

      var dif = diferencias(doc, foto);
      if (!dif.length) {
        log(sid, "PROCESO_OK", "verificacion OK: cambio igual a la foto (" + foto.momento + ") | total " + doc.total +
          " | impuesto " + doc.iva + " | " + resumen(doc));
        deferred.resolve();
        return;
      }

      // Lineas reparables: venta con descuento CAMBIO cuyo precio o valor manual no es el de la foto
      var estructuraOk = true, noReparables = [], reparables = [];
      var porSid = {};
      doc.items.forEach(function (it) { porSid[it.sid] = it; });
      Object.keys(foto.items).forEach(function (isid) {
        var f = foto.items[isid], it = porSid[isid];
        if (!it || f.tipo !== num(it.item_type) || difiere(f.qty, it.quantity)) { estructuraOk = false; return; }
        var malPrecio = difiere(f.price, it.price);
        var malManual = trampas(doc, foto).some(function (x) { return x.sid === isid; });
        if (!malPrecio && !malManual) return;
        if (esLineaCambio(it) || (f.cambio && num(it.item_type) === 1)) reparables.push(it);
        else noReparables.push(it);
      });
      if (doc.items.length !== Object.keys(foto.items).length) estructuraOk = false;

      log(sid, "PROCESO", "DESCUADRE detectado antes de facturar | " + dif.join(" | "));

      if (!estructuraOk) { bloquear("las lineas cambiaron desde que se presiono Pagar (" + dif.join(" | ") + ")"); return; }
      if (noReparables.length) {
        bloquear("lineas distintas a la foto que no son CAMBIO: " + noReparables.map(function (it) {
          return tipoTxt(it.item_type) + " " + it.alu + " " + foto.items[it.sid].price + " -> " + num(it.price);
        }).join(", "));
        return;
      }
      if (!reparables.length) { bloquear(dif.join(" | ")); return; }

      var loader = null;
      try {
        var ns = $injector.has("NotificationService") ? $injector.get("NotificationService") : null;
        if (ns && ns.ajaxLoader) loader = ns.ajaxLoader("Validando cambio", "Corrigiendo precio del cambio...");
      } catch (e) { }
      var cerrarLoader = function () { try { if (loader && loader.close) loader.close(); } catch (e) { } loader = null; };

      // PUT por item con row_version actual (Prism recalcula la venta y cambia el row_version de los demas)
      var leerItem = function (isid) {
        return $http({ method: "GET", headers: headers(),
          url: "/v1/rest/document/" + sid + "/item/" + isid + "?cols=sid,alu,row_version,price,quantity,manual_disc_value,manual_disc_type,manual_disc_reason" })
          .then(function (r) { return arr(r.data)[0]; });
      };
      var reparaItem = function (isid, intento) {
        var f = foto.items[isid];
        return leerItem(isid).then(function (it) {
          if (!it) throw "item " + isid + " no encontrado";
          var motivo = esMotivoCambio(it.manual_disc_reason) ? it.manual_disc_reason : "CAMBIO";
          var datos = { manual_disc_value: f.price, manual_disc_type: 0, manual_disc_reason: motivo };
          log(sid, "PROCESO", "corrigiendo linea CAMBIO | " + it.alu + " | precio " + num(it.price) + " / valor manual " +
            it.manual_disc_value + " -> " + f.price + " | row_version " + it.row_version);
          return $http({ method: "PUT", headers: headers(), data: [datos],
            url: "/v1/rest/document/" + sid + "/item/" + isid + "?filter=row_version,eq," + it.row_version })
            .catch(function (err) {
              if (err && err.status === 404 && !intento) {
                log(sid, "PROCESO", "row_version cambio en " + it.alu + ", reintentando");
                return reparaItem(isid, 1);
              }
              throw err;
            });
        });
      };
      var MAX_PASADAS = 3;
      var pasada = function (n) {
        return leerDocumento($http, sid).then(function (d) {
          var pend = d.items.filter(function (it) {
            var f = foto.items[it.sid];
            if (!f || num(it.item_type) !== 1 || !(esLineaCambio(it) || f.cambio)) return false;
            return difiere(f.price, it.price) || trampas(d, foto).some(function (x) { return x.sid === it.sid; });
          });
          if (!pend.length || n > MAX_PASADAS) return;
          log(sid, "PROCESO", "pasada " + n + " de correccion | " + pend.map(function (it) { return it.alu; }).join(", "));
          var c = $q.when();
          pend.forEach(function (it) { c = c.then(function () { return reparaItem(it.sid); }); });
          return c.then(function () { return pasada(n + 1); });
        });
      };

      pasada(1).then(function () {
        return leerDocumento($http, sid);
      }).then(function (doc2) {
        cerrarLoader();
        var dif2 = diferencias(doc2, foto);
        if (dif2.length) {
          bloquear("despues de corregir sigue distinto a la foto: " + dif2.join(" | "));
          return;
        }
        log(sid, "PROCESO_OK", "cambio corregido | igual a la foto (" + foto.momento + ") | total " + doc2.total +
          " | impuesto " + doc2.iva + " | " + resumen(doc2));
        deferred.resolve();
      }).catch(function (err) {
        cerrarLoader();
        bloquear("error al corregir: " + (err && err.status ? "HTTP " + err.status : err));
      });

    }).catch(function (err) {
      // Si no se puede leer el documento no se sabe si esta bien: se bloquea
      bloquear("no se pudo leer el documento: " + (err && err.status ? "HTTP " + err.status : err));
    });

    return deferred.promise;
  }];

  registrarPrimero(["before_navPosTenderPrintUpdate", "before_navPosTenderUpdateOnly"], verificarAntesDeFacturar);

  // ------------------------------------------------------------------ 3) CONTROL FINAL (solo informa)
  var controlFinal = ["$q", "$http", "$injector", "$timeout", function ($q, $http, $injector, $timeout) {
    var foto = leerFoto();
    var sid = foto ? foto.sid : "";
    if (window.TkpGuardaCambio.activo && sid) {
      $timeout(function () {
        leerDocumento($http, sid).then(function (doc) {
          if (doc.status !== 4) return;   // aun no finalizado (o se cancelo): no se informa
          sessionStorage.removeItem(CLAVE);
          var dif = diferencias(doc, foto);
          if (dif.length) log(sid, "MENSAJE", "ALERTA: el cambio FINALIZO distinto a la foto: " + dif.join(" | ") + " | " + resumen(doc));
          else log(sid, "PROCESO_OK", "cambio finalizado igual a la foto | total " + doc.total + " | impuesto " + doc.iva);
        }).catch(function () { });
      }, 8000);
    }
    return $q.when();
  }];
  ButtonHooksManager.addHandler(["after_navPosTenderPrintUpdate", "after_navPosTenderUpdateOnly"], controlFinal);

  try { console.log("[GuardaCambio] v" + VERSION + " cargado"); } catch (e) { }
})();