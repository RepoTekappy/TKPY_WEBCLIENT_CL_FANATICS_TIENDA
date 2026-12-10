/*
 * TEKAPPY - GuardaDevolucionCliente v1.0-CL (01-12-2026) - Samsonite Chile WebClient 4.3 (base: version Argentina)
 *
 * Problema: al presionar "Remover cliente" Prism vuelve el documento al nivel de precio por defecto
 * (price_lvl 1) y ejecuta DocumentPriceLevelChangeApply. Las lineas de DEVOLUCION sin descuento
 * toman el precio actual del nivel 1 en vez del precio de la factura original.
 *   Ej. NC 800357120009587561: TRAVEL BACKPACK 179.990 -> 189.990 (NC -899.950 -> -919.950).
 *
 * Que hace (SOLO cuando se quita el cliente):
 *   1. before_posTransactionRemoveCustomer: foto del precio de cada linea de devolucion (no bloquea).
 *   2. after_posTransactionRemoveCustomer: espera el recalculo de Prism y, si una linea de devolucion
 *      de la foto cambio de precio, le devuelve el precio de la foto con precio manual
 *      (manual_disc_value, tipo 0) por REST (row_version actual, hasta 3 pasadas) y recarga la pantalla.
 *   3. Al Pagar: si hay foto de este documento y alguna de esas lineas sigue distinta, la corrige;
 *      si no se puede, NO deja pasar a la pantalla de pago.
 *   Lineas agregadas despues de quitar el cliente o lineas de venta: no se tocan.
 * Log: [GuardaDevolucion] en el log de ventas (TkpLogVenta) y en la consola.
 * Desactivar: TkpGuardaDevolucion.activo = false o quitar la linea de customizations.html.
 */
(function () {
  "use strict";

  var VERSION = "1.0-CL";
  var CLAVE = "TKP_GUARDA_DEVOLUCION";

  window.TkpGuardaDevolucion = window.TkpGuardaDevolucion || {};
  if (window.TkpGuardaDevolucion.activo === undefined) window.TkpGuardaDevolucion.activo = true;
  if (window.TkpGuardaDevolucion.tolMonto === undefined) window.TkpGuardaDevolucion.tolMonto = 1; // CLP
  if (window.TkpGuardaDevolucion.motivo === undefined) window.TkpGuardaDevolucion.motivo = "DEVOLUCION";
  window.TkpGuardaDevolucion.version = VERSION;

  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  var difiere = function (a, b) { return Math.abs(num(a) - num(b)) > num(window.TkpGuardaDevolucion.tolMonto); };
  var activo = function () { return window.TkpGuardaDevolucion.activo !== false; };

  var log = function (sid, accion, detalle) {
    try { console.log("[GuardaDevolucion] " + accion + " | " + detalle); } catch (e) { }
    try {
      if (window.TkpLogVenta && typeof window.TkpLogVenta.registrar === "function") {
        window.TkpLogVenta.registrar(sid || "", accion, "[GuardaDevolucion] " + detalle);
      }
    } catch (e) { }
  };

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
    return { Accept: "application/json, text/plain, */*", "Auth-Session": sessionStorage.getItem("PRISMAUTH") || "" };
  };
  var arr = function (data) {
    if (angular.isArray(data)) return data;
    if (data && angular.isArray(data.data)) return data.data;
    return data ? [data] : [];
  };

  var COLS = "sid,status,bt_cuid,price_lvl,transaction_total_amt," +
    "item.sid,item.alu,item.item_type,item.quantity,item.price,item.original_price," +
    "item.manual_disc_value,item.manual_disc_type,item.manual_disc_reason,item.row_version";
  var leerDocumento = function ($http, sid) {
    return $http({ method: "GET", url: "/v1/rest/document/" + sid + "?cols=" + COLS, headers: headers() }).then(function (r) {
      var doc = arr(r.data)[0];
      if (!doc) throw "documento no encontrado";
      doc.items = doc.items || doc.item || [];
      return doc;
    });
  };
  var devoluciones = function (doc) { return doc.items.filter(function (it) { return num(it.item_type) === 2; }); };

  var guardarFoto = function (f) { try { sessionStorage.setItem(CLAVE, JSON.stringify(f)); } catch (e) { } };
  var leerFoto = function (sid) {
    try {
      var f = JSON.parse(sessionStorage.getItem(CLAVE) || "null");
      return (f && f.sid === String(sid)) ? f : null;
    } catch (e) { return null; }
  };

  // lineas de la foto que siguen en el documento y cambiaron de precio
  var pendientes = function (doc, foto) {
    return devoluciones(doc).filter(function (it) {
      var f = foto.items[it.sid];
      return f && difiere(f.price, it.price);
    });
  };
  var resumen = function (lista, foto) {
    return lista.map(function (it) { return it.alu + " x" + Math.abs(num(it.quantity)) + " " + num(it.price) + " (foto " + foto.items[it.sid].price + ")"; }).join(" ; ");
  };

  // PUT por item con row_version actual; reintenta una vez si cambio (404)
  var reparaItem = function ($http, sid, foto, isid, intento) {
    return $http({ method: "GET", headers: headers(),
      url: "/v1/rest/document/" + sid + "/item/" + isid + "?cols=sid,alu,row_version,price,manual_disc_value,manual_disc_type,manual_disc_reason" })
      .then(function (r) {
        var it = arr(r.data)[0];
        if (!it) throw "item " + isid + " no encontrado";
        var datos = { manual_disc_value: foto.items[isid].price, manual_disc_type: 0,
          manual_disc_reason: it.manual_disc_reason || window.TkpGuardaDevolucion.motivo };
        log(sid, "PROCESO", "devolucion " + it.alu + " cambio de precio al quitar el cliente: " + num(it.price) +
          " -> " + foto.items[isid].price + " (precio manual) | row_version " + it.row_version);
        return $http({ method: "PUT", headers: headers(), data: [datos],
          url: "/v1/rest/document/" + sid + "/item/" + isid + "?filter=row_version,eq," + it.row_version })
          .catch(function (err) {
            if (err && err.status === 404 && !intento) return reparaItem($http, sid, foto, isid, 1);
            throw err;
          });
      });
  };

  // corrige en pasadas (Prism recalcula el documento y cambia row_version de las otras lineas)
  var corregir = function ($q, $http, sid, foto) {
    var pasada = function (n) {
      return leerDocumento($http, sid).then(function (doc) {
        var pend = pendientes(doc, foto);
        if (!pend.length) return { ok: true, doc: doc };
        if (n > 3) return { ok: false, doc: doc, pend: pend };
        var c = $q.when();
        pend.forEach(function (it) { c = c.then(function () { return reparaItem($http, sid, foto, it.sid); }); });
        return c.then(function () { return pasada(n + 1); });
      });
    };
    return pasada(1);
  };

  var recargar = function ($injector) {
    try { var st = $injector.get("$state"); st.go(st.current, {}, { reload: true }); } catch (e) { }
  };

  // ------------------------------------------------------------------ 1) FOTO antes de quitar el cliente
  var tomarFoto = ["$q", "$http", "$injector", function ($q, $http, $injector) {
    var d = $q.defer();
    var sid = sidDocumento($injector);
    if (!activo() || !sid) { d.resolve(); return d.promise; }
    leerDocumento($http, sid).then(function (doc) {
      var dev = devoluciones(doc);
      if (!dev.length) return;
      var foto = { sid: String(doc.sid), cliente: doc.bt_cuid || "", items: {} };
      dev.forEach(function (it) { foto.items[it.sid] = { alu: it.alu, price: num(it.price), qty: Math.abs(num(it.quantity)) }; });
      guardarFoto(foto);
      log(sid, "PROCESO", "foto de devoluciones antes de quitar el cliente | " +
        dev.map(function (it) { return it.alu + " x" + Math.abs(num(it.quantity)) + " " + num(it.price); }).join(" ; "));
    }).catch(function (err) {
      log(sid, "PROCESO_ERR", "no se pudo tomar la foto: " + (err && err.status ? "HTTP " + err.status : err));
    }).finally(function () { d.resolve(); });   // nunca bloquea quitar el cliente
    return d.promise;
  }];

  // ------------------------------------------------------------------ 2) DESPUES de quitar el cliente
  var despues = ["$q", "$http", "$injector", "$timeout", function ($q, $http, $injector, $timeout) {
    var sid = sidDocumento($injector);
    var foto = sid ? leerFoto(sid) : null;
    if (!activo() || !foto) return $q.when();
    var intentos = 0, MAX = 8;      // ~12 s esperando el recalculo de Prism
    var revisar = function () {
      intentos++;
      leerDocumento($http, sid).then(function (doc) {
        var pend = pendientes(doc, foto);
        if (!pend.length) {
          if (intentos < MAX) { $timeout(revisar, 1500); }
          else { log(sid, "PROCESO_OK", "sin cambios de precio en las devoluciones al quitar el cliente"); }
          return;
        }
        log(sid, "PROCESO", "precio de devolucion cambio al quitar el cliente | " + resumen(pend, foto));
        return corregir($q, $http, sid, foto).then(function (res) {
          if (res.ok) {
            log(sid, "PROCESO_OK", "devoluciones corregidas al precio original | total " + num(res.doc.transaction_total_amt));
            recargar($injector);
          } else {
            log(sid, "MENSAJE", "ALERTA: no se pudo devolver el precio original: " + resumen(res.pend, foto));
          }
        });
      }).catch(function (err) {
        log(sid, "PROCESO_ERR", "error revisando devoluciones: " + (err && err.status ? "HTTP " + err.status : err));
      });
    };
    $timeout(revisar, 1500);
    return $q.when();
  }];

  // ------------------------------------------------------------------ 3) AL PAGAR (solo si se quito el cliente)
  var alPagar = ["$q", "$http", "$injector", function ($q, $http, $injector) {
    var d = $q.defer();
    var sid = sidDocumento($injector);
    var foto = sid ? leerFoto(sid) : null;
    if (!activo() || !foto) { d.resolve(); return d.promise; }
    var bloquear = function (motivo) {
      log(sid, "MENSAJE", "BLOQUEADO al pagar: " + motivo);
      try {
        var toast = $injector.has("NotificationService") ? $injector.get("NotificationService") : null;
        if (toast) toast.addAlert("El precio de una devolucion cambio al quitar el cliente y no se pudo corregir (" + motivo +
          "). Quite la linea y vuelva a traerla desde la factura original.", "Validación");
      } catch (e) { }
      d.reject();
    };
    corregir($q, $http, sid, foto).then(function (res) {
      if (res.ok) { d.resolve(); }
      else { bloquear(resumen(res.pend, foto)); }
    }).catch(function (err) {
      bloquear(err && err.status ? "HTTP " + err.status : String(err));
    });
    return d.promise;
  }];

  ButtonHooksManager.addHandler(["before_posTransactionRemoveCustomer", "before_posTouchRemoveCustomer"], tomarFoto);
  ButtonHooksManager.addHandler(["after_posTransactionRemoveCustomer", "after_posTouchRemoveCustomer"], despues);
  ButtonHooksManager.addHandler(["before_posTransactionTenderTransaction"], alPagar);

  try { console.log("[GuardaDevolucion] v" + VERSION + " cargado"); } catch (e) { }
})();
