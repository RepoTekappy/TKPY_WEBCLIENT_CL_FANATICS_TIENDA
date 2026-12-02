app.service("VyVFilaActiva", function($http, $q, ModelService2, ModelService) {
    var vyvUpdateItemNote = function(item, tempItem) {
        return ModelService.get("Item", {
            document_sid: tempItem.document_sid,
            sid: tempItem.sid
        }).then(function(data) {
            itemOrder = data[0];
            newNote10 = [];
            newNote10 = tailorItems.filter(e => e.alu !== item.alu);
            if (newNote10) itemOrder.note10 = angular.toJson(newNote10);
            else itemOrder.note10 = "";
            itemOrder.save()
        })
    };
    this.vyvUpdateItem = async function(items, item) {
        var results = [];
        for (let tempItem of items) {
            if (!tempItem.tailorItems) tempItem.tailorItems = [];
            tailor = tempItem.note10;
            if (tailor != "") {
                if (tailor.charAt(0) === "[") {
                    tailorItems = JSON.parse(tailor);
                    existe = tailorItems.find(i => i.alu === item.alu);
                    if (existe) {
                        let results2 = await vyvUpdateItemNote(item, tempItem, tailorItems);
                        console.log("resolve " + results2)
                    }
                }
            }
        }
    }
});
prismApp.controller("vyvnewCustomerController", ["$scope", "$q", "Details", "$uibModalInstance", "ModelService", "PrismUtilities", "NotificationService", "prismSessionInfo", function($scope, $q, t, n, ModelService, PrismUtilities, NotificationService, o) {
    "use strict";
    var deferred = $q.defer();
    $scope.Details = t, $scope.closeNewCustomerModal = function(e) {
        n.close(e);
        deferred.reject()
    }, $scope.GuardarCliente = function($event) {
        var continuar = true;
        var camposRequeridos = "";
        var form = document.getElementById("frmValidaCliente2");
        for (var i = 0; i < form.elements.length; i++) {
            if (form.elements[i].value === "" && form.elements[i].hasAttribute("required")) {
                camposRequeridos += "\r\n *" + form.elements[i].placeholder;
                continuar = false
            }
        }
        if (continuar) {
            var cedu = document.getElementById("info1").value;
            $scope.form.searchFilter = cedu;
            var GeneralConfig = "";
            var RUTEsGenerico = false;
            var lstRutsGenericos = {};
            ModelService.get("Customization", {
                filter: "name,eq,VyVProxy",
                cols: "configuration"
            }).then(function(config) {
                if (config.length > 0) {
                    GeneralConfig = config[0].configuration;
                    if (GeneralConfig.length > 0) {
                        var RutsGenericos = GeneralConfig.split(";").find(configItem => configItem.split("=")[0].replace(/(\r\n|\n|\r)/gm, "") == "RutsGenericos");
                        if (!PrismUtilities.isNullOrEmpty(RutsGenericos)) {
                            lstRutsGenericos = RutsGenericos.split("=")[1].replace(/({|})/gm, "").split(",");
                            RUTEsGenerico = lstRutsGenericos.includes(cedu)
                        }
                    }
                }
                var filter = "info1,lk," + cedu + "*";
                ModelService.get("Customer", {
                    filter: filter
                }).then(function(customers) {
                    $scope.customers = customers;
                    if (customers.length > 0) {
                        NotificationService.addAlert("RUT ya registrado, por favor verifique", "1185")
                    } else {
                        var nomb = document.getElementById("nombre1").value;
                        var apel = document.getElementById("apellido").value;
                        var notas = document.getElementById("notas").value;
                        var ddlSexo = document.getElementById("sexo");
                        var selectedValueSexo = ddlSexo.options[ddlSexo.selectedIndex].value;
                        var ddlTipoCliente = document.getElementById("tipoCliente");
                        var selectedValueTipoCliente = ddlTipoCliente.options[ddlTipoCliente.selectedIndex].value;
                        var msgValidation = "El (los) siguiente(s) campo(s) es(son) requerido(s): ";
                        var msgValidationTipoIdentidad = "\n\nEl campo RUT debe contener solo ";
                        var blnTodoOk = true;
                        if (nomb == "") {
                            msgValidation += "\n * Nombre";
                            blnTodoOk = false
                        }
                        if (apel == "") {
                            msgValidation += "\n * Apellido";
                            blnTodoOk = false
                        }
                        if (cedu == "") {
                            msgValidation += "\n * RUT";
                            blnTodoOk = false
                        }
                        if (!RUTEsGenerico) {
                            info1.value = cedu.replace(/\./g, "");
                            info1.value = info1.value.replace(/\./g, "");
                            info1.value = info1.value.replace(/-/g, "");
                            var strDigitoRUT = info1.value.substr(-1).toUpperCase();
                            if (info1.value.length > 9) {
                                msgValidation += "El campo RUT no puede ser mayor a 9 caracteres. ";
                                blnTodoOk = false
                            } else if (info1.value.length < 7) {
                                msgValidation += "El campo RUT no puede ser menor a 7 caracteres. ";
                                blnTodoOk = false
                            } else {
                                var numbers = /^[-+]?[0-9]+$/;
                                if (!info1.value.substring(0, info1.value.length - 1).match(numbers)) {
                                    msgValidation += msgValidationTipoIdentidad + "numeros. Solo en el Dígito Verificador puede haber una K.";
                                    blnTodoOk = false
                                } else {
                                    var intRUT = info1.value.substring(0, info1.value.length - 1);
                                    var Digito;
                                    var Contador = 2;
                                    var Multiplo;
                                    var Acumulador = 0;
                                    var RutDigito;
                                    while (intRUT != 0) {
                                        var parteentera = intRUT % 10;
                                        Multiplo = parteentera * Contador;
                                        Acumulador = Acumulador + Multiplo;
                                        intRUT = Math.floor(intRUT / 10);
                                        Contador = Contador + 1;
                                        if (Contador == 8) {
                                            Contador = 2
                                        }
                                    }
                                    Digito = 11 - Acumulador % 11;
                                    RutDigito = Digito.toString().trim();
                                    if (Digito == 10) {
                                        RutDigito = "K"
                                    }
                                    if (Digito == 11) {
                                        RutDigito = "0"
                                    }
                                    if (strDigitoRUT == RutDigito) {
                                        info1.value = info1.value.substring(0, info1.value.length - 1) + "-" + strDigitoRUT
                                    } else {
                                        msgValidation += "Dígito Verificador del RUT no corresponde.";
                                        blnTodoOk = false
                                    }
                                }
                            }
                        }
                        if (blnTodoOk) msgValidation = "";
                        if (document.getElementById("correo").validity.patternMismatch) {
                            msgValidation += "\n Formato de correo inválido.";
                            blnTodoOk = false
                        }
                        if (blnTodoOk) {
                            var customer = ModelService.create("Customer");
                            customer.first_name = nomb.toUpperCase();
                            customer.last_name = apel.toUpperCase();
                            customer.info1 = cedu.toUpperCase();
                            var valorRut = cedu.replace("-", "");
                            valorRut = valorRut.replace(".", "");
                            var cuerpo = valorRut.slice(0, -1);
                            customer.customer_id = cuerpo;
                            customer.max_discount_percent = 100;
                            if (notas != "") customer.Notes = notas;
                            var blnnewAdd = false;
                            var blnnewEml = false;
                            var blnnewPhn = false;
                            var blnnewPhnO = false;
                            var tflag = 0;
                            var newAdd = ModelService.create("Address");
                            newAdd.field = document.getElementById("direccion").value;
                            var addType = null;
                            if (newAdd.field != "") {
                                blnnewAdd = true;
                                tflag++;
                                ModelService.get("Addresstype", {
                                    cols: "sid,type_name",
                                    filter: "subsidiary_sid,eq," + o.get().subsidiarysid,
                                    sort: "type_name,ASC"
                                }).then(function(t) {
                                    addType = t
                                });
                                newAdd.Address_Line_1 = newAdd.field;
                                var comuna = document.getElementById("comuna").value;
                                var ciudad = document.getElementById("ciudad").value;
                                if (comuna != "") newAdd.Address_Line_2 = comuna;
                                if (ciudad != "") newAdd.Address_Line_3 = ciudad;
                                if (selectedValueSexo != "") newAdd.Address_Line_4 = selectedValueSexo;
                                if (selectedValueTipoCliente != "") newAdd.Address_Line_5 = selectedValueTipoCliente;
                                newAdd.Primary_Flag = true;
                                newAdd.active = true
                            }
                            var newEml = ModelService.create("Email");
                            newEml.field = document.getElementById("correo").value;
                            var emlType = null;
                            if (newEml.field != "") {
                                blnnewEml = true;
                                tflag++;
                                ModelService.get("Emailtype", {
                                    cols: "sid,email_type",
                                    filter: "sbs_sid,eq," + o.get().subsidiarysid,
                                    sort: "email_type,asc"
                                }).then(function(t) {
                                    emlType = t
                                });
                                newEml.Email_Address = newEml.field;
                                newEml.Primary_Flag = true
                            }
                            var newPhn = ModelService.create("Phone");
                            newPhn.field = document.getElementById("telefono").value;
                            var newPhnO = ModelService.create("Phone");
                            newPhnO.field = document.getElementById("telefonoO").value;
                            var phnType = null;
                            if (newPhn.field != "" || newPhnO.field != "") {
                                blnnewPhn = true;
                                tflag++;
                                ModelService.get("Phonetype", {
                                    cols: "sid,phone_type",
                                    filter: "sbs_sid,eq," + o.get().subsidiarysid,
                                    sort: "phone_type,asc"
                                }).then(function(t) {
                                    phnType = t
                                });
                                if (newPhn.field != "") {
                                    newPhn.Phone_No = newPhn.field;
                                    newPhn.Primary_Flag = true
                                }
                                if (newPhnO.field != "") {
                                    blnnewPhnO = true;
                                    tflag++;
                                    newPhnO.Phone_No = newPhnO.field
                                }
                            }
                            var nflag = 0;
                            var cust_sid = "";
                            var promise = customer.insert().then(function(data) {
                                console.log(customer.sid);
                                cust_sid = customer.sid;
                                if (blnnewAdd) {
                                    newAdd.Address_Type_SID = PrismUtilities.responseParser(addType)[0].sid;
                                    customer.addAddress(newAdd);
                                    nflag = 1
                                }
                                if (blnnewPhn) {
                                    newPhn.Phone_Type_SID = PrismUtilities.responseParser(phnType)[0].sid;
                                    if (nflag == 0) {
                                        customer.addPhone(newPhn);
                                        nflag = 2
                                    }
                                }
                                if (blnnewEml) {
                                    newEml.Email_type_SID = PrismUtilities.responseParser(emlType)[0].sid;
                                    if (nflag == 0) {
                                        customer.addEmail(newEml);
                                        nflag = 3
                                    }
                                }
                                if (blnnewPhnO) {
                                    newPhnO.Phone_Type_SID = PrismUtilities.responseParser(phnType)[1].sid;
                                    if (nflag == 0) {
                                        customer.addPhone(newPhnO);
                                        nflag = 4
                                    }
                                }
                            }, function() {
                                NotificationService.addAlert("No se pudo crear el cliente", "1185")
                            });
                            promise.then(function() {
                                n.close(cust_sid), deferred.resolve(cust_sid);
                                document.getElementById("nombre1").value = "";
                                document.getElementById("apellido").value = "";
                                document.getElementById("direccion").value = "";
                                document.getElementById("ciudad").value = "";
                                document.getElementById("comuna").value = "";
                                document.getElementById("correo").value = "";
                                document.getElementById("telefono").value = "";
                                document.getElementById("telefonoO").value = "";
                                document.getElementById("notas").value = "";
                                ddlSexo.selectedIndex = 0;
                                ddlTipoCliente.selectedIndex = 0
                            }, function() {
                                n.close(cust_sid), deferred.resolve(cust_sid)
                            })
                        } else {
                            NotificationService.addAlert(msgValidation, "1185")
                        }
                    }
                })
            })
        } else {
            NotificationService.addAlert("El (los) siguiente(s) campo(s) es(son) requerido(s): " + camposRequeridos, "1185")
        }
    }
}]);
var app = window.angular.module("prismPluginsVyV.pos.register.controllers.VyVitemType", []).controller("vyvItemTypeController", ["$scope", "$q", "NotificationService", "ModelService", "$uibModal", "prismSessionInfo", "SharedData", function(e, r, i, m, u, p, k) {
    e.VyVDataFactiva = function(j) {
        var dt = null;
        try {
            dt = JSON.parse(j)
        } catch (e) {
            return null
        }
        if (dt) {
            if (dt.tip === "RETIRO") return dt.tip + " " + dt.sna;
            if (dt.tip === "DESPACHO") return dt.tip + " desde " + dt.sna
        }
        return null
    };
    e.openItemDetails = function(x) {
				
        e.selectedIndex = -1, e.filaName = "", e.tipo = x;
		
        if (x === 0) {
            e.titulo = "RETIRO"
        }
        if (x === 1) {
            e.titulo = "DESPACHO"
        }
        var n = r.defer();
        return e.item = e.document.items[e.selectedItem], e.itemModalPromise = u.open({
            backdrop: !1,
            keyboard: !1,
            windowClass: "lg",
            templateUrl: "/plugins/FilaActiva/vyvpos-itemdetails-partial.htm",
            controller: "vyvposItemDetailsController",
            scope: e,
            resolve: {
                FilaActivaData: function() {
                    return GetFilaActivaStock(e.document.items[e.selectedItem].invn_sbs_item_sid)
                },
                ItemDetails: function() {
                    return {
                        Document: e.document,
                        tab: "shipping",
                        SelectedItemNumber: function() {
                            return angular.copy(e.selectedItem)
                        },
                        HasDocumentShipping: function() {
                            return angular.copy(e.hasDocumentShipping)
                        }
                    }
                }
            }
        }), e.itemModalPromise.result.then(function(x) {
            console.log(e.filaActivaData);
            k.focusItemLookupInput = !0, e.isCostOverride = "OVERRIDE" === e.permissions.seeitemcost, e.isAllow = "ALLOW" === e.permissions.seeitemcost, x.refreshItems && (e.promptForSerNo = x.doSerNoPrompt, e.promptForLotNo = x.doLotNoPrompt), e.focusItem(), e.refreshTransactionDetails();
            var res = {
                tip: e.titulo,
                sna: x.selectedStoreFa.store_name,
                sno: x.selectedStoreFa.store_number,
                ssi: x.selectedStoreFa.store_sid
            };
            var l = e.document.items[e.selectedItem];
            l.note4 = e.titulo + " " + x.selectedStoreFa.store_name;
            l.note3 = angular.toJson(res);
            l.save().then(function() {
                console.log("saveOk");
                d.resolve()
            })
        }), n.promise
    }, e.VyVinitItemType = function(t) {
        var d = r.defer();
        var l = e.document.items[e.selectedItem];
        var modalOptions = {
            backdrop: "static",
            keyboard: true,
            size: "",
            controller: "ModalFilaActivaCtrl",
            controllerAs: "fa",
            templateUrl: "/plugins/FilaActiva/vyvFilaActiva-partial.htm",
            scope: e,
            resolve: {
                filaActivaData: function() {
                    return GetFilaActivaStock(l.invn_sbs_item_sid)
                },
                extra: {
                    tipo: t
                }
            }
        };
        var modalInstance = u.open(modalOptions);
        modalInstance.result.then(function(res) {
            l.note3 = angular.toJson(res);
            l.save().then(function() {
                console.log("saveOk");
                d.resolve()
            })
        })["catch"](function(error) {
            $state.go($state.current, {}, {
                reload: true
            });
            d.reject()
        });
        return d.promise
    };

    function GetFilaActivaStock(itemSid) {
        let n, r, i = [];
        return m.get("SBSInventoryQty", {
            invn_sbs_item_sid: itemSid,
            filter: "(subsidiary_sid,eq," + p.get().subsidiarysid + ")AND(store_sid,ne," + p.get().storesid + ")",
            cols: "quantity,store_sid,sid"
        }).then(function(itemSid) {
            return n = itemSid, m.get("Store", {
                filter: "(subsidiary_sid,eq," + p.get().subsidiarysid + ")AND(active,eq,true)AND(sid,ne," + p.get().storesid + ")",
                cols: "store_number,store_name,sid,server_address",
                sort: "store_number,asc"
            })
        }).then(function(o) {
            return r = o, angular.forEach(r, function(r) {
                var o = n.filter(function(itemSid) {
                    return r.sid === itemSid.store_sid
                })[0];
				
                r.server_address && i.push({
                    store_sid: r.sid,
                    store_number: r.store_number,
                    store_name: r.store_name,
                    quantity: o ? o.quantity : 0,
                    requestedQty: e.document.items[e.selectedItem].quantity,
                    sid: itemSid,
                    docSid: e.document.items[e.selectedItem].sid,
                    item_type: e.document.items[e.selectedItem].item_type,
                    order_type: e.document.items[e.selectedItem].order_type
                })
            }), i
        })
    }
}]);
prismApp.controller("ModalFilaActivaCtrl", ["$scope", "filaActivaData", "$uibModalInstance", "$q", "$http", "$uibModal", "NotificationService", "Templates", "ModelService", "extra", "SharedData", "Templates", function(e, t, n, r, i, o, s, a, c, b, k, l) {
    "use strict";
    e.filaName = "";
    e.tipo = b.tipo;
    if (b.tipo === 0) {
        e.nombrePlaceHolder = "Ingrese nobre de quien retira";
        e.titulo = "RETIRO"
    }
    if (b.tipo === 1) {
        e.nombrePlaceHolder = "Ingrese nobre de quien recibe";
        e.titulo = "DESPACHO"
    }
    e.filaDireccion = "";
    e.openItemDetails = function(x) {
        var n = r.defer();
        return e.item = e.document.items[e.selectedItem], e.itemModalPromise = o.open({
            backdrop: !1,
            keyboard: !1,
            windowClass: "lg",
            templateUrl: "/plugins/FilaActiva/vyvpos-itemdetails-partial.htm",
            controller: "vyvposItemDetailsController",
            scope: e,
            resolve: {
                ItemDetails: function() {
                    return {
                        Document: e.document,
                        tab: x,
                        SelectedItemNumber: function() {
                            return angular.copy(e.selectedItem)
                        },
                        HasDocumentShipping: function() {
                            return angular.copy(e.hasDocumentShipping)
                        }
                    }
                }
            }
        }), e.itemModalPromise.result.then(function(x) {
            k.focusItemLookupInput = !0, e.isCostOverride = "OVERRIDE" === e.permissions.seeitemcost, e.isAllow = "ALLOW" === e.permissions.seeitemcost, x.refreshItems && (e.promptForSerNo = x.doSerNoPrompt, e.promptForLotNo = x.doLotNoPrompt), e.focusItem(), e.refreshTransactionDetails()
        }), n.promise
    }, e.selectedIndex = -1, e.filaActivaData = t, e.ok = function() {
        var result = {
            tip: e.titulo,
            dir: e.filaDireccion,
            nom: e.filaName,
            qty: e.filaActivaData[e.selectedIndex].quantity,
            sna: e.filaActivaData[e.selectedIndex].store_name,
            sno: e.filaActivaData[e.selectedIndex].store_number,
            ssi: e.filaActivaData[e.selectedIndex].store_sid
        };
        n.close(result)
    }, e.checkSelectedStore = function(t) {
        var n = {
                process: !1,
                qty: t.requestedQty,
                sid: t.sid,
                index: e.selectedIndex
            },
            r = [{
                Params: {
                    DocumentItemSid: t.docSid,
                    StoreSid: t.store_sid,
                    NewItemType: 3,
                    NewOrderType: 6,
                    NewQty: n.qty
                },
                MethodName: "GetOHQtyBeforeItemUpdated"
            }];
        e.itemQtyRPCCheck(r, n, e.changeFullFillmentDataQty)
    }, e.itemQtyRPCCheck = function(t, n, c) {
        var l = r.defer();
        return i.post("/v1/rpc", t).then(function(t) {
            if (l.resolve(), 200 === t.status)
                if (0 === (t = t.data[0]).params.result) n.process = !0, "function" == typeof c && c(n);
                else {
                    var r = t.params;
                    r.sid = n.sid, 268 === t.params.result ? r.useButton = "oh" : r.useButton = "avail", e.selectItemQtyModal = o.open({
                        backdrop: "static",
                        keyboard: !1,
                        controller: "SelectItemQtyController",
                        templateUrl: a.Template.pos.register.qty_check(),
                        scope: e,
                        resolve: {
                            paramsQty: function() {
                                return r
                            }
                        }
                    }), e.selectItemQtyModal.result.then(function(t) {
                        e.processing = !0, t.action ? (-1 !== ["qty_oh", "qty_avail", "req_qty"].indexOf(t.action) && (n.process = !0, n.qty = "req_qty" === t.action ? t.item.actualqty : "qty_oh" === t.action ? t.item.ohqty : t.item.availableqty), "function" == typeof c && c(n)) : (n.process = !1, "function" == typeof c && c(n))
                    }, function() {
                        n.process = !1, "function" == typeof c && c(n)
                    })
                }
            else s.addAlert("3664", "3665"), n.process = !1, "function" == typeof c && c(n)
        }, function(e) {
            angular.noop()
        }), l.promise
    }, e.changeFullFillmentDataQty = function(t) {
        void 0 !== t && "process" in t && !0 === t.process && (e.fullfillmentData[t.index].requestedQty = t.qty, n.close(e.fullfillmentData[e.selectedIndex]))
    }, e.selectRow = function(t) {
        e.selectedIndex === t ? e.selectedIndex = -1 : e.selectedIndex = t
    }, e.selectStore = function() {
        e.checkSelectedStore(e.fullfillmentData[e.selectedIndex])
    }, e.cancel = function() {
        n.close()
    }
}]);
window.angular.module("prismPluginsVyV.pos.register.controllers.vyvposItemDetails", []).controller("vyvposItemDetailsController", ["$scope", "$rootScope", "prismSessionInfo", "NotificationService", "$uibModalInstance", "ItemDetails", "$uibModal", "Templates", "PrismUtilities", "$stateParams", "ModelService", "ModelService2", "LineDisplay", "$timeout", "DocumentItems", "$q", "_Associates", "ResourceNotificationService", "DocumentPersistedData", "$translate", "SerNoLookupSvc", "LotNoLookupSvc", "Transaction", "Customer", "$locale", "FilaActivaData", function(e, t, n, r, i, o, s, a, c, l, d, u, m, p, f, v, h, g, _, y, b, S, w, D, k, z) {
    "use strict";
    e.filaActivaData = z;
    var indiceFechaDesp = new Date;
    e.opcionesDespacho = [];
    pmueveFecha(1);

    function pmueveFecha(n) {
        indiceFechaDesp.setDate(indiceFechaDesp.getDate() + n);
        if (indiceFechaDesp < new Date) {
            indiceFechaDesp = new Date
        }
        e.opcionesDespacho = [];
        for (let i = 0; i < 7; i++) {
            var fecTemp = new Date;
            fecTemp.setDate(indiceFechaDesp.getDate() + i);
            var temp = fecTemp.toLocaleString("es-cl", {
                weekday: "long",
                day: "numeric",
                month: "long"
            });
            e.opcionesDespacho.push({
                fecha: temp
            })
        }
    }

    function I() {
        e.originalData = angular.copy(e.docInfo.Items[e.selectedItem])
    }

    function C() {
        var t = [e.item.activity_percent, e.item.activity2_percent, e.item.activity3_percent, e.item.activity4_percent, e.item.activity5_percent];
        return c.validateTotal(t, 100)
    }

    function A(t) {
        var n = v.defer(),
            r = {
                process: !1,
                qty: e.form.quantity,
                sid: e.item.invn_sbs_item_sid,
                closeWindow: t
            };
        return e.portraitNotes.SelectedNote = "", e.mustCheckAvailableQty ? d.get("Inventory", {
            cols: "non_inventory",
            filter: "(sid,eq," + e.item.invn_sbs_item_sid + ")"
        }).then(function(t) {
            if (void 0 !== t && 1 === t.length && !1 === t[0].non_inventory) {
                void 0 !== e.item.item_type && null !== e.item.item_type && "" !== e.item.item_type || (e.item.item_type = 4 === e.document.status && "number" == typeof e.document.order_type ? 3 : 1), void 0 !== e.item.order_type && null !== e.item.order_type && "" !== e.item.order_type || (e.item.order_type = 4 === e.document.status && "number" == typeof e.document.order_type ? 0 : void 0);
                var i = [{
                    Params: {
                        DocumentItemSid: e.item.sid,
                        StoreSid: void 0 !== e.item.fulfill_store_sid && null !== e.item.fulfill_store_sid && "" !== e.item.fulfill_store_sid ? e.item.fulfill_store_sid : e.session.storesid,
                        NewItemType: e.item.item_type,
                        NewOrderType: e.item.order_type,
                        NewQty: r.qty
                    },
                    MethodName: "GetOHQtyBeforeItemUpdated"
                }];
                e.itemQtyRPCCheck(i, r, e.updateItemDetails), n.resolve()
            } else void 0 !== t && 1 === t.length && !0 === t[0].non_inventory && (r.process = !0, e.updateItemDetails(r), n.resolve())
        }) : (r.process = !0, e.updateItemDetails(r), n.resolve()), n.promise
    }

    function T(e, t, n) {
        var r = 0,
            i = 0;
        switch (n) {
            case "amt":
            case "price":
                r = t - .05, i = t + .05;
                break;
            case "pct":
                r = 98 * t / 100, i = 102 * t / 100
        }
        return e >= r && e <= i
    }

    function P() {
        var e = v.defer(),
            t = !0,
            n = {
                activityPercents: function() {
                    return C()
                },
                reasonRequired: function() {
                    return O()
                }
            };
        return angular.forEach(n, function(e) {
            e || (t = !1)
        }), t ? e.resolve() : (n.activityPercents || r.addAlert("2392", "2393"), n.reasonRequired || r.addAlert("2912", "2913"), e.reject()), e.promise
    }

    function O() {
        var t = !0;
        return e.form.discountInput && e.form.discountInput > 0 && e.isDiscReasonReq && (t = null !== e.form.manual_disc_reason && "" !== e.form.manual_disc_reason && void 0 !== e.form.manual_disc_reason), t
    }

    function x(e, t) {
        var n;
        for (n in e)
            if (e[n] === t) return n
    }

    function M(t) {
        _.DocumentInformation.SelectedItem = t, e.selectedItem = t, e.item = e.docInfo.Items[t], e.selectedItemNumber = t, e.setValues(), e.setButtons(), e.isItemAtOtherStores(), I()
    }

    function E() {
        var t;
        void 0 === e.item.note1 || 0 === e.item.note1.length || "" === c.regex.replace.spaces(e.item.note1) ? (t = "", e.hasNote1 = "") : (t = e.item.note1, e.hasNote1 = "*");
        var n;
        void 0 === e.item.note2 || 0 === e.item.note2.length || "" === c.regex.replace.spaces(e.item.note2) ? (n = "", e.hasNote2 = "") : (n = e.item.note2, e.hasNote2 = "*");
        var r;
        void 0 === e.item.note3 || 0 === e.item.note3.length || "" === c.regex.replace.spaces(e.item.note3) ? (r = "", e.hasNote3 = "") : (r = e.item.note3, e.hasNote3 = "*");
        var i;
        void 0 === e.item.note4 || 0 === e.item.note4.length || "" === c.regex.replace.spaces(e.item.note4) ? (i = "", e.hasNote4 = "") : (i = e.item.note4, e.hasNote4 = "*");
        var o;
        void 0 === e.item.note5 || 0 === e.item.note5.length || "" === c.regex.replace.spaces(e.item.note5) ? (o = "", e.hasNote5 = "") : (o = e.item.note5, e.hasNote5 = "*");
        var s;
        void 0 === e.item.note6 || 0 === e.item.note6.length || "" === c.regex.replace.spaces(e.item.note6) ? (s = "", e.hasNote6 = "") : (s = e.item.note6, e.hasNote6 = "*");
        var a;
        void 0 === e.item.note7 || 0 === e.item.note7.length || "" === c.regex.replace.spaces(e.item.note7) ? (a = "", e.hasNote7 = "") : (a = e.item.note7, e.hasNote7 = "*");
        var l;
        void 0 === e.item.note8 || 0 === e.item.note8.length || "" === c.regex.replace.spaces(e.item.note8) ? (l = "", e.hasNote8 = "") : (l = e.item.note8, e.hasNote8 = "*");
        var d;
        void 0 === e.item.note9 || 0 === e.item.note9.length || "" === c.regex.replace.spaces(e.item.note9) ? (d = "", e.hasNote9 = "") : (d = e.item.note9, e.hasNote9 = "*");
        var u;
        return void 0 === e.item.note10 || 0 === e.item.note10.length || "" === c.regex.replace.spaces(e.item.note10) ? (u = "", e.hasNote10 = "") : (u = e.item.note10, e.hasNote10 = "*"), {
            note1: t,
            note2: n,
            note3: r,
            note4: i,
            note5: o,
            note6: s,
            note7: a,
            note8: l,
            note9: d,
            note10: u
        }
    }
    var L, N, q = $("#itemSerialNumber"),
        R = $("#itemLotNumber"),
        F = function() {
            q.removeAttr("ng-blur")
        },
        B = function() {
            R.removeAttr("ng-blur")
        },
        j = function() {
            q.attr("ng-blur", "validateSerNo(item,form.itemDetailsForm.serNoForm)")
        },
        U = function() {
            R.attr("ng-blur", "validateLotNo(item)")
        };
    e.form = {
        editOrderItem: !1,
        viewMode: void 0 === l.mode,
        maxCustDiscount: 100,
        maxEmployeeDiscount: 100,
        saving: !1,
        quantity: angular.copy(e.item.quantity)
    }, w.Item.active = e.item, e.precision = e.session.preferences.regional_settings_decimal_spaces_number, e.isDiscReasonReq = e.toBoolean(e.session.preferences.documents_reason_comments_doc_reason_required_discount), e.isCustomerRequiredForDiscount = e.toBoolean(e.session.preferences.transactions_general_require_customer_for_manual_discount), e.item ? (e.oldShipping = angular.copy(e.item.shipping_amt), e.oldQty = angular.copy(e.item.quantity)) : (e.oldShipping = 0, e.oldQty = 0), e.selectedItemNumber = e.selectedItem, e.notes = "", e.masterStoreList = {}, e.noteEditorDisabled = !0, e.showNextButtonDisabled = !0, e.showPreviousButtonDisabled = !0, e.NotificationPromise = {}, e.neededPermissions = [], e.hasDocumentShipping = o.HasDocumentShipping(), e.promptForSerNo = !1, e.promptForLotNo = !1, e.updatedAssociate = !1, e.discAmtInput = !0, e.changeDiscType = function(t) {
        e.form.discountType = t, e.discAmtInput = "pct" !== t, e.form.discountInput = "price" === t ? e.item.price : 0, e.form.itemDetailsForm.$dirty = !1
    }, e.showItemDiscount = function() {
        e.showDiscountModalOpen = s.open({
            backdrop: "static",
            keyboard: !1,
            templateUrl: a.Template.pos.register.show_discount(),
            controller: "itemShowDiscountController",
            resolve: {
                DiscountData: function() {
                    return {
                        itemSid: e.docInfo.Items[e.selectedItemNumber].sid,
                        documentData: e.document
                    }
                }
            }
        }), e.showDiscountModalOpen.result.then(function(t) {
            t && d.get("Item", {
                document_sid: e.document.sid,
                sid: e.item.sid,
                cols: "*"
            }).then(function(t) {
                e.item = t[0], e.lty_pgm_name = 3 === e.item.lty_type ? e.lty_pgm_name : ""
            })
        }, function(e) {
            angular.noop()
        })
    }, e.associateChanged = function(t, n) {
        e.updatedAssociate = t
    }, e.cancel = function() {
        F(), B(), angular.copy(e.originalData, e.docInfo.Items[e.selectedItem]), e.promptForSerNo = !1, e.promptForLotNo = !1, e.closeForm()
    }, e.refreshDetails = function() {
        i.close({
            refreshItems: !1,
            doSerNoPrompt: !1,
            doLotNoPrompt: !1
        }), p(function() {
            e.itemDetails("inventory", ["seeitemcost"])
        }, 1e3)
    }, e.item.fulfill_store_sid && d.get("Store", {
        filter: "sid,eq," + e.item.fulfill_store_sid,
        cols: "store_name"
    }).then(function(t) {
        e.fulfillment_location = t[0].store_name
    }), e.updateCommisionAmount = function() {}, e.showNext = function() {
        M(e.selectedItemNumber + 1)
    }, e.showPrevious = function() {
        M(e.selectedItemNumber - 1)
    }, e.isItemAtOtherStores = function() {
        e.storeList = [], d.get("Store", {
            cols: "sid,store_code,store_name,address1,address2",
            filter: "(active,eq,true)AND(subsidiary_sid,eq," + n.get().subsidiarysid + ")"
        }).then(function(t) {
            e.masterStoreList = c.responseParser(t);
            for (var r = 0, i = e.masterStoreList.length; r < i; r++) e.storeList.push({
                store_code: e.masterStoreList[r].store_code,
                store_name: e.masterStoreList[r].store_name,
                address: ("" === e.masterStoreList[r].address1 ? "" : e.masterStoreList[r].address1) + ("" === e.masterStoreList[r].address2 ? "" : ", " + e.masterStoreList[r].address2),
                quantity: 0,
                store_sid: e.masterStoreList[r].sid,
                subsidiary_sid: n.get().subsidiarysid
            });
            return d.get("SBSInventoryQty", {
                invn_sbs_item_sid: e.item.invn_sbs_item_sid,
                cols: "quantity,store_sid,subsidiary_sid"
            }).then(function(t) {
                e.inventoryObject = c.responseParser(t);
                for (var r = 0, i = e.masterStoreList.length; r < i; r++)
                    for (var o = 0, s = e.inventoryObject.length; o < s; o++) e.inventoryObject[o].subsidiary_sid.length > 0 && e.masterStoreList[r].sid === e.inventoryObject[o].store_sid && n.get().subsidiarysid === e.inventoryObject[o].subsidiary_sid && (e.storeList[r].quantity = e.inventoryObject[o].quantity);
                e.itemOHQtyGrid = {
                    showColumnFooter: !1,
                    enableHorizontalScrollbar: 2,
                    enableSorting: !0,
                    enableColumnResizing: !0,
                    enableColumnMenus: !1,
                    onRegisterApi: function(t) {
                        e.itemOHQtyGridApi = t
                    },
                    columnDefs: [{
                        name: y.instant("875"),
                        field: "quantity",
                        width: 100,
                        minWidth: 60
                    }, {
                        name: y.instant("563"),
                        field: "store_code",
                        width: 100,
                        minWidth: 60
                    }, {
                        name: y.instant("1798"),
                        field: "store_name"
                    }, {
                        name: y.instant("1392"),
                        field: "address"
                    }],
                    data: e.storeList
                }
            })
        })
    }, e.detectDuplicateAssociates = function(t, n) {
        var i = [e.item.employee1_sid, e.item.employee2_sid, e.item.employee3_sid, e.item.employee4_sid, e.item.employee5_sid],
            o = i.indexOf(t);
        if (i.indexOf(t, o + 1) > -1) switch (r.addAlert("2390", "2391"), n) {
            case 1:
                e.item.employee2_sid = "";
                break;
            case 2:
                e.item.employee3_sid = "";
                break;
            case 3:
                e.item.employee4_sid = "";
                break;
            case 4:
                e.item.employee5_sid = "";
                break;
            default:
                e.item.employee1_sid = ""
        }
    }, e.okToSave = function() {
        return !e.form.saving && (!(e.form.viewMode && !e.form.itemDetailsForm.$dirty) && ((!e.form.itemDetailsForm.$dirty || !e.form.itemDetailsForm.$invalid) && (!e.form.itemDetailsForm.discountInput || !e.isDiscReasonReq || null !== e.form.manual_disc_reason && void 0 !== e.form.manual_disc_reason && "" !== e.form.manual_disc_reason || !e.form.itemDetailsForm.discountInput.$dirty || !(e.form.discountInput > 0 && "price" !== e.form.discountType || e.form.discountInput !== e.item.price && "price" === e.form.discountType))))
    };
    var G = function(t) {
            0 === parseInt(e.form.quantity) ? n.permissions.isAllowed("voiditem") ? n.permissions.needsOverride("voiditem") ? r.overridePrompt("voiditem").result.then(function(n) {
                n ? A(t) : (r.addAlert("4610", "1185"), e.form.saving = !1)
            }) : A(t) : (r.addAlert("4610", "1185"), e.form.saving = !1) : A(t)
        },
        V = function(t) {
            t && (e.NotificationPromise.$close && e.NotificationPromise.$close(), i.close({
                refreshItems: !0,
                doSerNoPrompt: e.promptForSerNo,
                doLotNoPrompt: e.promptForLotNo
            }), w.Item.active = {}), e.form.saving = !1
        };
    e.saveDetails = function(t, i) {
        var o = function() {
                P().then(function() {
                    if (2 === e.item.item_type && e.item.shipping_amt > e.oldShipping && e.item.returned_item_invoice_sid && (e.item.shipping_amt = e.oldShipping, g.showWarning(y.instant("5299"), y.instant("5300"))), e.form.itemDetailsForm.$dirty || i)
                        if (e.form.itemDetailsForm.discountInput && e.form.itemDetailsForm.discountInput.$dirty) switch (e.form.discountType) {
                            case "price":
                                e.form.discountInput !== e.item.price ? n.permissions.needsOverride("GiveItemDiscount") ? r.overridePrompt("GiveItemDiscount").result.then(function(e) {
                                    e ? s().then(function() {
                                        G(t)
                                    }) : V(t)
                                }) : e.validPriceDiscounts().then(function() {
                                    s().then(function() {
                                        A(t)
                                    })
                                }, function() {
                                    e.form.saving = !1
                                }) : V(t);
                                break;
                            default:
                                if (n.permissions.needsOverride("GiveItemDiscount")) r.overridePrompt("GiveItemDiscount").result.then(function(e) {
                                    e ? s().then(function() {
                                        G(t)
                                    }) : V(t)
                                });
                                else switch (e.form.discountType) {
                                    case "amt":
                                        e.validAmtDiscounts(t).then(function() {
                                            s().then(function() {
                                                A(t)
                                            })
                                        }, function() {
                                            e.form.saving = !1, t && A(t)
                                        });
                                        break;
                                    case "pct":
                                        e.validPctDiscounts().then(function() {
                                            s().then(function() {
                                                A(t)
                                            })
                                        }, function() {
                                            e.form.saving = !1
                                        })
                                }
                        } else G(t);
                        else V(t)
                }, function() {
                    e.totalActivityPercents() ? V(t) : e.form.saving = !1
                })
            },
            s = function() {
                var t = v.defer();
                return w.overrideDiscount("item", e.form.discountInput, e.form.discountType).then(function(n) {
                    e.form.discountInput = n, e.setDiscount(), t.resolve()
                }), t.promise
            };
        F(), B(), e.form.saving = !0, e.form.itemDetailsForm.serNoForm.$dirty && e.item.serial_number ? e.validateSerNo(e.item, e.form.itemDetailsForm.serNoForm).then(function(t) {
            t ? e.form.itemDetailsForm.lotNoForm.$dirty ? e.validateLotNo(e.item).then(function(t) {
                t ? o() : (U(), e.form.saving = !1)
            }) : o() : (j(), e.form.saving = !1)
        }) : e.form.itemDetailsForm.lotNoForm.$dirty && e.item.lot_number ? e.validateLotNo(e.item).then(function(t) {
            t ? o() : (U(), e.form.saving = !1)
        }) : o()
    }, e.changeQty = function() {
        if (parseFloat(e.form.quantity) < 0) e.form.quantity = 1;
        else {
            var t = k.NUMBER_FORMATS.DECIMAL_SEP,
                n = e.item.inventory_use_quantity_decimals ? parseInt(e.item.inventory_use_quantity_decimals) : 0;
            if (n) {
                var r = e.form.quantity.toString(),
                    i = r.indexOf(t);
                "0" === r[0] && i < 0 ? e.item && 3 === e.item.item_type && l && "edit" === l.mode || (e.form.quantity = null) : 1 * r.slice(i + 1).length === n && 0 === parseFloat(e.form.quantity) && (e.form.quantity = 1)
            } else 0 === parseFloat(e.form.quantity) && (e.item && 3 === e.item.item_type && l && "edit" === l.mode || (e.form.quantity = null))
        }
        e.item.serial_type > 0 && (e.promptForSerNo = !0), e.item.lot_type > 0 && e.form.quantity > e.originalData.quantity && (e.promptForLotNo = !e.item.lot_number)
    }, e.updateItemDetails = function(t) {
        var o = function() {
            e.item.discount_reason = e.item.total_discount_reason, n.permissions.clearCollection(), s ? (e.form.saving = !1, e.NotificationPromise.$close && e.NotificationPromise.$close(), i.close({
                selectedStoreFa: e.filaActivaData[e.selectedIndex],
                refreshItems: !0,
                doSerNoPrompt: e.promptForSerNo,
                doLotNoPrompt: e.promptForLotNo
            })) : d.get("Document", e.document.params).then(function(t) {
                e.document = t[0], e.document.getItems().then(function() {
                    e.form.saving = !1, e.setValues(), e.form.itemDetailsForm.$setPristine(), e.discAmtInput = !0, I()
                })
            })
        };
        if (!0 === t.process) {
            var s = t.closeWindow;
            t.qty !== e.item.quantity && (e.item.quantity = t.qty), e.document.updateItem(e.item).then(function(t) {
                t && (e.item = t), "price" === e.form.discountType || ("amt" === e.form.discountType || "pct" === e.form.discountType) && e.form.discountInput > 0 ? d.get("ItemDiscount", {
                    document_sid: e.document.sid,
                    doc_item_sid: e.item.sid,
                    cols: "*",
                    filter: "(disc_source,eq,30)AND(disc_category,eq,1)",
                    sort: "created_datetime,desc",
                    limit: 1
                }).then(function(t) {
                    if (t.length > 0) switch (e.form.discountType) {
                        case "amt":
                            T(parseFloat(t[0].disc_value), parseFloat(t[0].disc_orig_value), "amt") || g.showError(y.instant("2472"), y.instant("4925"), null, !0);
                            break;
                        case "pct":
                            T(parseFloat(t[0].disc_value), parseFloat(t[0].disc_orig_value), "pct") || g.showError(y.instant("2472"), y.instant("4925"), null, !0);
                            break;
                        case "price":
                            T(parseFloat(t[0].disc_value), parseFloat(t[0].disc_orig_value), "price") || g.showError(y.instant("2472"), y.instant("4925"), null, !0)
                    }
                    o()
                }) : o()
            }, function(t) {
                var n = t.data[0];
                switch (e.form.saving = !0, t.status) {
                    case 408:
                        switch (n.errorcode) {
                            case 256:
                                r.addAlert("3068", "3069");
                                break;
                            default:
                                r.addAlert(n.errormsg, "1185")
                        }
                        break;
                    case 500:
                        switch (n.errorcode) {
                            case 117:
                                r.addAlert("3731", "3732");
                                break;
                            default:
                                r.addAlert(n.errormsg, "1185")
                        }
                        break;
                    default:
                        r.addAlert(n.errormsg, "1185")
                }
                d.get("Document", e.document.params).then(function(t) {
                    e.document = t[0], e.document.getItems().then(function() {
                        e.item = e.document.items[e.selectedItemNumber], e.setValues(), e.form.saving = !1, e.form.itemDetailsForm.$setPristine(), e.discAmtInput = !0, I()
                    })
                })
            })
        } else o()
    }, e.validAmtDiscounts = function(t) {
        var n = v.defer(),
            r = parseFloat(e.form.discountInput);
        return 2 === e.item.item_type && (r *= -1), 0 === r || isNaN(r) ? (t || g.showError(y.instant("6272"), y.instant("6271"), null, !0), n.reject()) : (r > e.item.original_price * e.form.quantity ? (r = e.item.original_price * e.form.quantity, e.form.discountInput = r, g.showError(y.instant("2472"), y.instant("2471") + " " + y.instant("4925"), null, !0)) : e.form.discountInput = r, n.resolve()), n.promise
    }, e.validPriceDiscounts = function() {
        var t = v.defer(),
            n = parseFloat(e.form.discountInput);
        return n < 0 ? (e.formData.discountInput = 0, g.showError(y.instant("6272"), y.instant("6271"), null, !1), t.reject()) : 2 === e.item.item_type ? (n *= -1, e.formData.discountInput = n, t.resolve()) : t.resolve(), t.promise
    }, e.validPctDiscounts = function() {
        var t = v.defer(),
            n = parseFloat(e.form.discountInput);
        return 2 === e.item.item_type ? n *= -1 : n < 0 && (g.showError(y.instant("6272"), y.instant("6271"), null, !0), t.reject()), 0 !== parseFloat(n) ? (n > 100 ? (e.form.discountInput = 100, g.showError(y.instant("2472"), y.instant("2471") + " " + y.instant("4925"), null, !0)) : parseFloat(e.form.discountInput) > e.form.maxEmployeeDiscount && (e.form.discountInput = e.form.maxEmployeeDiscount, g.showError(y.instant("3220"), y.instant("4910") + e.form.maxEmployeeDiscount + "%", null, !0)), t.resolve()) : (g.showError(y.instant("6272"), y.instant("6271"), null, !0), t.reject()), t.promise
    }, e.setDiscount = function() {
        switch (e.item.manual_disc_value = e.form.discountInput, e.item.manual_disc_reason = e.form.manual_disc_reason, e.form.discountType) {
            case "price":
                e.item.manual_disc_type = 0;
                break;
            case "pct":
                e.item.manual_disc_type = 1;
                break;
            default:
                e.item.manual_disc_type = 2
        }
    }, e.shippingAddress = function() {
        e.item.st_cuid ? D.get(e.item.st_cuid).then(function(t) {
            e.shippingAddressModalOpen = s.open({
                backdrop: "static",
                keyboard: !1,
                windowClass: "iDarkDetails lockScroll fullContent",
                template: '<customer-address-select close="$ctrl.close;" dismiss="$ctrl.dismiss()" document="$ctrl.document" item="$ctrl.item" type="$ctrl.type"> </customer-address-select>',
                controllerAs: "$ctrl",
                controller: function() {
                    this.close = e.shippingAddressModalOpen.close, this.dismiss = e.shippingAddressModalOpen.dismiss, this.document = e.document, this.item = e.item, this.type = "item"
                }
            }), e.shippingAddressModalOpen.result.then(function(t) {
                t && e.saveDetails(!1, !0)
            }, function(e) {
                angular.noop()
            })
        }) : g.showWarning("2358", "5488")
    }, e.prepareColumns = function(e) {
        D.prepareSpecialColumns(e)
    }, e.shippingCustomer = function() {
        if (e.isPortrait) e.docSearch = !1, e.selectCustomerModal = s.open({
            backdrop: "static",
            keyboard: !1,
            windowClass: "full",
            templateUrl: a.Template.pos.global.customer_search(),
            controller: "customer_lookup_ctrl",
            scope: e,
            resolve: {
                Referring: function() {
                    return {
                        page: "item"
                    }
                }
            }
        });
        else {
            var t = {},
                r = {
                    multiSelect: !1
                };
            t.title = "Customer Search", t.gridName = "customer", t.endPoint = "/api/common/customerList", t.appendFilter = "((sbsno,eq," + n.get().subsidiarynumber + ")OR(sharetype,eq,1))AND(custtype,eq,0)AND(active,eq,true)", t.sort = "lastname,asc", t.appendCols = "fullname", t.gridSettings = r, t.onSearchColumnSelection = e.prepareColumns, D.useCentrals && (t.appendHeader = {
                "Centrals-Mode": "Only"
            }), e.populatedShippingCustomerModalOpen = D.openModalSearch(t), e.populatedShippingCustomerModalOpen.result.then(function(t) {
                t && t.$value && t.$value.length && (e.item.st_cuid = t.$value[0].sid, D.get(e.item.st_cuid).then(function(t) {
                    e.item.st_first_name = t.firstname, e.item.st_last_name = t.lastname, t.custaddress && t.custaddress.length && (e.item.st_address_uid = t.custaddress[0].sid, e.item.st_address_line1 = t.custaddress[0].address1, e.item.st_address_line2 = t.custaddress[0].address2, e.item.st_address_line3 = t.custaddress[0].address3, e.item.st_address_line4 = t.custaddress[0].address4, e.item.st_address_line5 = t.custaddress[0].address5, e.item.st_address_line6 = t.custaddress[0].address6, e.item.st_postal_code = t.custaddress[0].postalcode, e.item.st_country = t.custaddress[0].countrysid), e.saveDetails(!1, !0)
                }))
            }, function(e) {
                angular.noop()
            })
        }
    }, e.newCustomerOpen = function() {
        e.newCustomerModal = s.open({
            backdrop: "static",
            keyboard: !1,
            templateUrl: "/plugins/FilaActiva/document-customer.htm",
            controller: "vyvnewCustomerController",
            scope: e,
            resolve: {
                Details: function() {
                    return {
                        Document: null,
                        QuickCustomer: !1
                    }
                }
            }
        }).result.then(function(value) {
            e.addShipToCustomer(value);
            console.log("New customer: " + value)
        }, function(error) {
            console.log("Reject: " + error)
        })["catch"](function(error) {
            console.log("error" + error)
        })
    }, e.mueveFechaDesp = function(n) {
        pmueveFecha(n)
    }, e.addShipToCustomer = function(cust_id) {
        e.item.st_cuid = cust_id, e.item.save().then(function() {
            e.refreshTransactionDetails()
        })
    }, e.removeShipToCustomer = function() {
        null !== e.item.st_cuid && (e.item.st_cuid = null, e.item.st_id = null, e.item.st_address_uid = null, e.item.st_last_name = null, e.item.st_first_name = null, e.item.st_title = null, e.item.st_company_name = null, e.item.st_tax_area_name = null, e.item.st_tax_area2_name = null, e.item.st_price_lvl_name = null, e.item.st_price_lvl = null, e.item.st_security_lvl = null, e.item.st_primary_phone_no = null, e.item.st_email = null, e.item.st_address_line1 = null, e.item.st_address_line2 = null, e.item.st_address_line3 = null, e.item.st_address_line4 = null, e.item.st_address_line5 = null, e.item.st_address_line6 = null, e.item.st_postal_code = null, e.item.st_country = null, e.item.save().then(function() {
            e.refreshTransactionDetails()
        }))
    }, e.portraitNotes = {
        SelectedNote: ""
    }, e.portraitSetItemNote = function() {
        e.portraitNotes.SelectedNote && (e.form.notedetails = e.item["note" + e.portraitNotes.SelectedNote], e.editThisNote(e.item["note" + e.portraitNotes.SelectedNote], 1 * e.portraitNotes.SelectedNote))
    }, e.editThisNote = function(t, n) {
        e.form.notedetails = t, e.noteNumber = n, e.noteEditorDisabled = !1, e.editNoteDisabled = n, setTimeout(function() {
            angular.element("#itemNoteEditor").focus()
        }, 100)
    }, e.saveThisNote = function() {
        switch (e.form.notedetails = "" === c.regex.replace.spaces(e.form.notedetails) ? "" : e.form.notedetails, e.noteNumber) {
            case 2:
                e.item.note2 = e.form.notedetails, e.hasNote2 = "" === c.regex.replace.spaces(e.form.notedetails) ? "" : "*";
                break;
            case 3:
                e.item.note3 = e.form.notedetails, e.hasNote3 = "" === c.regex.replace.spaces(e.form.notedetails) ? "" : "*";
                break;
            case 4:
                e.item.note4 = e.form.notedetails, e.hasNote4 = "" === c.regex.replace.spaces(e.form.notedetails) ? "" : "*";
                break;
            case 5:
                e.item.note5 = e.form.notedetails, e.hasNote5 = "" === c.regex.replace.spaces(e.form.notedetails) ? "" : "*";
                break;
            case 6:
                e.item.note6 = e.form.notedetails, e.hasNote6 = "" === c.regex.replace.spaces(e.form.notedetails) ? "" : "*";
                break;
            case 7:
                e.item.note7 = e.form.notedetails, e.hasNote7 = "" === c.regex.replace.spaces(e.form.notedetails) ? "" : "*";
                break;
            case 8:
                e.item.note8 = e.form.notedetails, e.hasNote8 = "" === c.regex.replace.spaces(e.form.notedetails) ? "" : "*";
                break;
            case 9:
                e.item.note9 = e.form.notedetails, e.hasNote9 = "" === c.regex.replace.spaces(e.form.notedetails) ? "" : "*";
                break;
            case 10:
                e.item.note10 = e.form.notedetails, e.hasNote10 = "" === c.regex.replace.spaces(e.form.notedetails) ? "" : "*";
                break;
            default:
                e.item.note1 = e.form.notedetails, e.hasNote1 = "" === c.regex.replace.spaces(e.form.notedetails) ? "" : "*"
        }
        e.notes = E(), e.form.notedetails = "", e.noteEditorDisabled = !0, e.editNoteDisabled = 0
    }, e.loadReasons = function() {
        d.get("Reason", {
            cols: "name,default",
            filter: '(Name,NE,"Cust")AND(Name,NE,"Qty")AND(Name,NE,"Pkg")AND(Name,NE,"Lty")AND(subsidiary_sid,eq,' + n.get().subsidiarysid + ")AND(active,eq,true)AND(manual,eq,true)AND(reason_type,eq,10)",
            sort: "name,asc"
        }).then(function(t) {
            e.reasonList = c.responseParser(t), e.reasonList.forEach(function(t) {
                t["default"] && (e.form.manual_disc_reason = t.name)
            })
        })
    }, e.setButtons = function() {
        e.showNextButtonDisabled = !1, e.showPreviousButtonDisabled = !1, 0 === e.selectedItemNumber && 1 === e.docInfo.Items.length ? (e.showNextButtonDisabled = !0, e.showPreviousButtonDisabled = !0) : (0 === e.selectedItemNumber && (e.showPreviousButtonDisabled = !0), e.selectedItemNumber === e.docInfo.Items.length - 1 && (e.showNextButtonDisabled = !0)), e.disableEdit = 4 === e.document.status || 1 === e.item.promo_gift_item, e.disableEditLimited = 4 === e.document.status && e.document.so_cancel_flag || 1 === e.item.promo_gift_item || 5 === e.item.item_type, "number" == typeof e.item.order_type && (e.disableEdit = !1, e.form.editOrderItem = !1, e.form.editOrderItem = !1), (!e.disableEdit && 2 === e.item.kit_flag || 5 === e.item.kit_flag) && (e.disableEdit = !0, e.form.editOrderItem = !0), !e.disableEdit && e.form.viewMode && (e.disableEdit = e.form.viewMode, e.disableEditLimited = e.form.viewMode), e.document.so_cancel_flag && (e.disableEdit = !0), 2 === e.item.kit_flag || 5 === e.item.kit_flag ? e.disabAssociate = !0 : e.disabAssociate = !1
    }, e.loadPriceLevels = function() {
        u.get("Pricelevel2", {
            cols: "sid,active,pricelvlname,pricelvl",
            filter: "(sbssid,eq," + n.get().subsidiarysid + ")AND(active,eq,true)",
            sort: "pricelvlname,asc"
        }).then(function(t) {
            e.pricelevelList = c.responseParser(t)
        })
    }, e.loadTaxcodes = function() {
        u.get("TaxCode", {
            cols: "sid,taxcode,taxname",
            filter: "(sbssid,eq," + n.get().subsidiarysid + ")",
            sort: "taxcode,asc"
        }).then(function(t) {
            e.taxcodeList = c.responseParser(t)
        })
    }, e.loadEmployees = function() {
        e.associates = h, e.associateList = [], e.associates.get().then(function(t) {
            e.associateList = t
        })
    }, e.loadShippingMethods = function() {
        d.get("Shippingmethod", {
            cols: "sid,method",
            filter: "(active,eq,true)AND(subsidiary_sid,eq," + n.get().subsidiarysid + ")",
            sort: "method,ASC"
        }).then(function(t) {
            e.shipMethods = c.responseParser(t)
        })
    }, e.closeForm = function() {
        e.NotificationPromise.$close && e.NotificationPromise.$close(), i.close({
            refreshItems: !1,
            doSerNoPrompt: !1,
            doLotNoPrompt: !1
        })
    }, e.setValues = function() {
        e.form.discountType = "amt", e.form.discountInput = 0, e.form.manual_disc_reason = null, e.form.quantity = angular.copy(e.item.quantity), e.notes = E(), e.editNoteDisabled = 0, e.form.editOrderItem = 4 === e.document.status || 5 === e.item.kit_flag, e.form.editOrderItem ? e.item.order_quantity_filled < e.item.quantity && "number" == typeof e.item.order_type && (e.form.editOrderItem = !1) : 0 !== e.item.order_quantity_filled && "number" == typeof e.item.order_quantity_filled && (e.form.editOrderItem = !0), L = e.item.serial_number, N = e.item.lot_number
    }, e.changeTemplate = function(n) {
        "associate" !== n && (e.updatedAssociate = !1), e.tabs && (e.prevTab = x(e.tabs, !0)), e.tabs = {
            options: !1,
            main: !1,
            discounts: !1,
            inventory: !1,
            shipping: !1,
            associate: !1,
            notes: !1,
            onhand: !1
        }, "inventory" === n && (e.itemSerNos = f.getAllItemSerNos(e.docInfo.Items)), "onhand" === n && e.isItemAtOtherStores(), e.tabs[n] = !0, t.usePortraitMainTemplate = !1
    }, e.checkIfDuplicate = function(t, n) {
        f.checkIfDuplicate(t, n, e.itemSerNos, e.docInfo.Items)
    }, e.breakKit = function() {
        r.addConfirm("2450", "2451").then(function(t) {
            t && (e.item.kit_flag = 2, m.DisplayMessage.OnFirstLine("2452", n.get().preferences.pos_hardware_line_display_new_item_line1_alignment), e.saveDetails(!0, !0))
        })
    }, e.$watch("item.price_lvl_sid", function(t, n) {
        t !== n && (e.tempPriceLevel = n)
    }), e.checkPermPriceLevelChange = function() {
        "OVERRIDE" === e.permissions.poschangepricelevel && (e.canChangePriceLevel || r.overridePrompt("poschangepricelevel").result.then(function(t) {
            if (!t) return e.item.price_lvl_sid = e.tempPriceLevel, e.canChangePriceLevel = !1, !1;
            e.canChangePriceLevel = !0
        }))
    }, e.checkPermitemTaxCodeChange = function(t, n) {
        "OVERRIDE" === e.permissions.poschangeitemtaxcode && r.overridePrompt("poschangeitemtaxcode").result.then(function(r) {
            if (!r) return 1 === t ? e.item.tax_code = n : e.item.tax_code2 = n, e.canChangeItemTaxCode = !1, !1;
            e.canChangeItemTaxCode = !0
        })
    }, e.mustCheckAvailableQty = !1, e.$watch(function() {
        return e.form.quantity
    }, function(t, n) {
        e.mustCheckAvailableQty = t !== n && t > n
    }), e.initTypeAhead = function() {
        e.lookupEmployee1 = !1, e.lookupEmployee2 = !1, e.lookupEmployee3 = !1, e.lookupEmployee4 = !1, e.lookupEmployee5 = !1, e.associate1 = null, e.associate2 = null, e.associate3 = null, e.associate4 = null, e.associate5 = null
    }, e.employeeSelect = function(t, n, r, i) {
        switch (t) {
            case 2:
                e.item.employee2_sid = r;
                break;
            case 3:
                e.item.employee3_sid = r;
                break;
            case 4:
                e.item.employee4_sid = r;
                break;
            case 5:
                e.item.employee5_sid = r;
                break;
            default:
                e.item.employee1_sid = r
        }
        e.initTypeAhead()
    }, I(), e.loadReasons(), e.loadPriceLevels(), e.loadTaxcodes(), e.loadEmployees(), e.loadShippingMethods(), e.setValues(), e.setButtons(), e.initTypeAhead(), e.changeTemplate(t.usePortraitMainTemplate ? "main" : "discounts"), o.tab && e.changeTemplate(o.tab), e.disableLotNo = e.item.lot_number, e.serNoChanged = function(e) {
        e.serial_number !== L ? (e.serial_number = e.serial_number.toUpperCase(), j()) : F()
    }, e.serNoLookup = function(t) {
        var n = v.defer(),
            r = t.serial_number;
        return b.api.snLookup({
            item: t,
            needsValidation: !0
        }).then(function(i) {
            "lookup" === i ? e.serNoLookup(t) : "yes" === i ? (L = t.serial_number, e.form.itemDetailsForm.$setDirty(), F(), n.resolve()) : (t.serial_number = r, n.resolve())
        }, function(e) {
            t.serial_number = null, n.reject(e)
        }), n.promise
    }, e.validateSerNo = function(t, n) {
        var r = v.defer();
        return t.serial_number !== L ? e.checkIfDuplicate(t, n) || b.api.validateSN({
            item: t
        }).then(function(n) {
            "lookup" === n ? (r.resolve(!1), e.serNoLookup(t)) : "no" === n ? (t.serial_number = null, r.resolve(!1)) : (L = t.serial_number, F(), r.resolve(!0))
        }, function(e) {
            t.serial_number = null, r.resolve(!1)
        }) : r.resolve(!0), r.promise
    }, e.lotNoChanged = function(e) {
        e.lot_number !== N ? (e.lot_number = e.lot_number.toUpperCase(), U()) : B()
    }, e.lotNoLookup = function(t) {
        S.api.lnLookup({
            item: t,
            singleRow: !0
        }).then(function(n) {
            n && n.length && (t.lot_number = n[0].lotnumber, e.form.itemDetailsForm.$setDirty(), e.form.itemDetailsForm.lotNoForm.$setDirty(), $("#itemLotNumber").focus(), B())
        }, function(e) {})
    }, e.validateLotNo = function(t) {
        var n = v.defer();
        return t.lot_number !== N ? S.api.validateLN({
            item: t
        }).then(function(r) {
            "lookup" === r ? (n.resolve(!1), e.lotNoLookup(t)) : "no" === r ? (t.lot_number = null, n.resolve(!1)) : (N = t.lot_number, B(), n.resolve(!0))
        }, function(e) {
            t.lot_number = null, n.resolve(!1)
        }) : n.resolve(!0), n.promise
    }, e.checkEnter = function(e) {
        13 === e.keyCode && (e.preventDefault(), e.target.blur())
    }, e.selectRow = function(t) {
        e.selectedIndex === t ? e.selectedIndex = -1 : e.selectedIndex = t
    }
}]);
