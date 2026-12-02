//***V.1.0***
// ===================================================================================
// TEKAPPY v1.6 - Logica de medios de pago configurable (HQ / TIENDA)
// Lee REPORTUSER.TKP_CONFIGURACION_PRISM, NOMBRE_CONFIGURACION = 'LOGICA_MEDIOS_PAGO'
// (via /api-arpis/Api.php?url=getConfiguracionPrism) una vez al cargar Prism.
//   VALOR 'HQ'     -> logica del WebClient HQ
//   VALOR 'TIENDA' -> logica del WebClient de tienda
//   Sin fila, inactiva, valor desconocido o error -> 'TIENDA' (TKP_LOGICA_MP_DEFECTO)
// Diferencias controladas:
//   1) Validacion de medio de pago "UDF" (solo HQ: alerta y recarga).
//   2) Devoluciones con ECOMMERCE / MARKETPLACE / MITCHELLANDNESSS:
//      HQ = Prism registra el pago estandar; TIENDA = registro custom (otrosMediosPagoNOTransbank) sin nro. cuenta.
//   3) Reglas para anular vuelto (voidGiveTender).
// ===================================================================================
var TKP_LOGICA_MP_DEFECTO = 'TIENDA';
var TKP_LOGICA_MP = null;   // se completa al iniciar Prism

function TKP_logicaMediosPago() {
    return TKP_LOGICA_MP || TKP_LOGICA_MP_DEFECTO;
}
function TKP_esLogicaHQ() {
    return TKP_logicaMediosPago() === 'HQ';
}
function TKP_esMedioEcommerce(nombre) {
    return nombre == "ECOMMERCE" || nombre == "MARKETPLACE" || nombre == "MITCHELLANDNESSS";
}
// true = NO se permite anular el vuelto (mensaje "La Anulacion de Transbank no puede ser eliminada")
function TKP_bloqueaAnulacionVuelto(tender) {
    var esCasaMatrizOMP = (tender.tender_name == "Devolucion Casa Matriz" || tender.tender_name == "Devolución Casa Matriz" || tender.tender_name == "Mercado Pago Online");
    if (TKP_esLogicaHQ()) {
        return ((tender.tender_type === 2 && (tender.tender_name != "ECOMMERCE" && tender.tender_name != "MARKETPLACE" && tender.tender_name != "MITCHELLANDNESSS" && tender.tender_name != "UDF3" && tender.tender_name != "UDF4" && tender.tender_name != "UDF5")) ||
                tender.tender_type === 11) && !esCasaMatrizOMP;
    }
    return (tender.tender_type === 2 || tender.tender_type === 11) && !esCasaMatrizOMP && !TKP_esMedioEcommerce(tender.tender_name);
}
// Carga de la configuracion al iniciar Prism
ConfigurationManager.addHandler(['$http', function ($http) {
    $http({
        url: "/api-arpis/Api.php?url=getConfiguracionPrism",
        method: "POST",
        params: { "nombre": "LOGICA_MEDIOS_PAGO" },
        headers: { "accept": "application/json; charset=utf-8;" }
    }).then(function (resp) {
        var cfg = angular.fromJson(resp.data) || {};
        var valor = String(cfg.valor || '').trim().toUpperCase();
        if (cfg.estado === 'ok' && cfg.existe && cfg.activo == 1 && (valor === 'HQ' || valor === 'TIENDA')) {
            TKP_LOGICA_MP = valor;
        } else {
            TKP_LOGICA_MP = TKP_LOGICA_MP_DEFECTO;
            if (cfg.estado !== 'ok') { console.log('LOGICA_MEDIOS_PAGO: error leyendo configuracion, se usa ' + TKP_LOGICA_MP_DEFECTO, cfg); }
        }
        console.log('LOGICA_MEDIOS_PAGO = ' + TKP_LOGICA_MP);
    }, function (err) {
        TKP_LOGICA_MP = TKP_LOGICA_MP_DEFECTO;
        console.log('LOGICA_MEDIOS_PAGO: no se pudo leer la configuracion, se usa ' + TKP_LOGICA_MP_DEFECTO, err);
    });
}]);
// ===================== FIN TEKAPPY v1.6 ============================================
var API = {

    myvoidTransaction: function (typeProcess, $http, DocumentPersistedData, $translate, NotificationService, ResourceNotificationService, deferred, tender, scope, $state, ModelService, Transaction, numeroOperacion) {
        var payload = {
            "eftdata0": tender.eftdata0,
            "strTransactionSID": DocumentPersistedData.DocumentInformation.Sid,
            "tender_type": tender.tender_type,
            "operationNumber": numeroOperacion
        };
        NotificationService.ajaxLoader($translate.instant('TDC'), $translate.instant('P-TR'));
        $http.post('/v1/rest/calltransbankrefund', payload).then(function (data) {
            try {
                var payment = angular.fromJson(data.data);
                $(".modal").remove();
                $(".modal-backdrop").remove();

                if (!payment.code && !payment.ErrorCode && payment.OverallResult !== 'Failure' && data.status !== 501) {
                    if (payment.invc_sid == DocumentPersistedData.DocumentInformation.Sid) {
                        if (payment.authorization_code != "") {
                            if (typeProcess == 'give') {
                                console.log(new Date().getHours() + ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - servicio que reversa el pago ejecutado exitosamente");

                                deferred.resolve();

                            } else {
                                if (typeProcess == 'refund') {
                                    console.log(new Date().getHours() + ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - servicio que reversa el pago ejecutado exitosamente");
                                    deferred.resolve();
                                } else {

                                    ResourceNotificationService.showError($translate.instant('Validación'), "Operacion invalida");
                                    deferred.reject();
                                }
                            }
                        } else {
                            ResourceNotificationService.showError($translate.instant('Validación'), "No se pudo confirmar el reverso" + payment.strMessage);
                            deferred.reject();
                        }
                    }
                } else {
                    console.log(payment.errormsg);
                    if (payment.code || data.strMessage) { // if there is actual error text, show that otherwise show generic error
                        ResourceNotificationService.showError($translate.instant('Validación'), payment.strMessage);
                    } else {
                        ResourceNotificationService.showError($translate.instant('Validación'), $translate.instant('5283'));
                    }
                    deferred.reject();
                }
            } catch (err) {
                $(".modal").remove();
                $(".modal-backdrop").remove();
                ResourceNotificationService.showError($translate.instant('Validación'), 'Un error ha ocurrido en el proceso de reverso del pago:' + err.message);
                deferred.reject();
            }
        }, function (error) {
            $(".modal").remove();
            $(".modal-backdrop").remove();
            deferred.reject();
        });
        return deferred.promise;
    }

}

prismApp.controller("TBrefundTenderCtrl", ["$scope", "$window", "$q", "ExternalDataService", "ppTransbankPaymentService", "Toast", function ($scope, $window, $q, ExternalDataService, ppTransbankPaymentService, Toast) {
    var deferred = $q.defer();
    $scope.onInitTBRefund = function () {

        var deferred = $q.defer();
        if (ExternalDataService.scope.tender.mode == 'Give' && ExternalDataService.scope.tender.tenderType == 'CreditCard') {
            ppTransbankPaymentService.GetRefundTenders(ExternalDataService.scope.document.sid).then(function (data) {
                if (data.length > 0) {
                    //filtro la data de las que ya fueron anuladas
                    myArray = data.filter(ar => !$scope.givenTenders.find(rm => (rm.card_type_name == ar.card_type_name && (rm.amount * -1) == ar.amount)));
                    $scope.tbrfTenders = myArray;
                } else {
                    Toast.Warning('2920', 'No hay pagos registrados con este medio.');
                }
            });
        }
        return deferred.promise;
    };

}]);


ButtonHooksManager.addHandler(['before_posTenderTake', 'before_posTenderGive'],
    function ($q, $uibModal, $resource, DocumentPersistedData, PrismUtilities, NotificationService, Templates, ModelService, prismSessionInfo, CreditCardTypes, $timeout, $http, TenderTypes, PrintersService, ShopperDisplay, $state, $translate, ExternalDataService, Transaction, HookEvent, $rootScope, ResourceNotificationService, Toast, ppTransbankPaymentService,alertService,MetodoPagoService) {
        var deferred = $q.defer();
		console.log("posTenderGive 1");
        var TenderInfo = ExternalDataService.scope.tender;
        $rootScope.hookEvent = HookEvent;
        //to access the button access the target property of HookEvent
        var activatingButton = $rootScope.hookEvent.target;

        var document = [], // To store document information
            tender = [{ // To store Tender information
                amount: DocumentPersistedData.DocumentInformation.Tenders.CurrentAmt, // Tender amount from tender screen
                mode: DocumentPersistedData.DocumentInformation.Tenders.CurrentMode, // Tender Mode (take/give)
                type: DocumentPersistedData.DocumentInformation.Tenders.CurrentType, // Tender type (as integer)
                authcode: DocumentPersistedData.DocumentInformation.Tenders.AuthCode //Tender Auth code
            }],
            sessionInfo = prismSessionInfo.get(), // Configuring settings and calls to server module
            documentParams = {
                sid: DocumentPersistedData.DocumentInformation.Sid,
                cols: '*'
            },
            scope = ExternalDataService.scope;
        var tender_name = scope.tender.tenderType;
        var document_SID = DocumentPersistedData.DocumentInformation.Sid;

        var blnContinue = true;
        if (scope.activeTenderType != tender[0].type) {
            try {
                tender[0].type = scope.activeTenderType;
                var tmpobj = scope.availableTenders.find(selectedTenderobj =>
                    scope.activeTenderType == selectedTenderobj.index);
                if (PrismUtilities.isNullOrEmpty(tmpobj)) {
                    blnContinue = false;
                } else {
                    tender_name = tmpobj.name;
                }
            } catch (err) {
                blnContinue = false;
            }
        }
		console.log("posTenderGive 2");
		//*********************ARPIS COORDENADAS*******************************
		var arrLetras = ['A','B','C','D','E','F','G','H','I','J'];
		var arrNum = ['1','2','3','4','5'];
		letra1 = arrLetras[Math.floor(Math.random() * arrLetras.length)];
		numero1 = arrNum[Math.floor(Math.random() * arrNum.length)];
		letra2 = arrLetras[Math.floor(Math.random() * arrLetras.length)];
		numero2 = arrNum[Math.floor(Math.random() * arrNum.length)];
		letra3 = arrLetras[Math.floor(Math.random() * arrLetras.length)];
		numero3 = arrNum[Math.floor(Math.random() * arrNum.length)];
		
		var modalOptions =  {
							closeButtonText: 'Cancelar',
							headerText: 'Coordenadas',
							actionButtonText: 'Continuar',
							bodyText1: 'Favor ingresar coordenadas de autorización',
							C1: letra1+numero1,
							C2: letra2+numero2,
							C3: letra3+numero3
							};
		setTimeout(	function () { waitingDialog.hide(); }, 0);
		
		//*********************************************************************
		console.log("posTenderGive 3");

        function otrosMediosPagoNOTransbank(MetodoPago, TenderInfo) {
			console.log("otrosMediosPagoNOTransbank");
            var payload = {
                "amount": parseFloat(tender[0].amount)
            };
            var take = (tender[0].mode.toUpperCase() == 'TAKE');
            var path = take ? "payment" : "refund";
            var newTender = ModelService.create('Tender'); // create new tender object
            if (take) {
                newTender.taken = parseFloat(TenderInfo.amount);
            } else {
                newTender.given = parseFloat(TenderInfo.amount);
            }

            newTender.document_sid = document.sid; // set tender document sid                   
            newTender.creditAuth = TenderInfo.creditAuth; // set authorization code based on return authcode 
            newTender.authorization_code = TenderInfo.creditAuth;

            if (MetodoPago == "REDELCOM")
                newTender.eftdata3 = TenderInfo.card_number;
            if ((MetodoPago == "Devolucion Casa Matriz") || (MetodoPago == "Devolución Casa Matriz"))
            {
                newTender.eftdata4 = angular.element('#banco')[0].selectedOptions[0].innerText;
                newTender.eftdata5 = angular.element('#tipocta')[0].selectedOptions[0].innerText;
            }
                

            newTender.tender_type = tender[0].type;
            if(TKP_esLogicaHQ() && MetodoPago.includes("UDF")){   // TEKAPPY v1.6: validacion solo en logica HQ
                NotificationService.addAlert('Ocurrio un problema obteniendo el medio de pago', 'Validación').then(function(){
                    location.reload();
                });
            }else{
                newTender.tender_name = MetodoPago;
            }
            

            //newTender.creditType = payment.datatarjeta.split('~')[13];
            newTender.card_type_name = MetodoPago;

            ModelService.get('Document', documentParams).then(function (data) {
                document = data[0];

                document.addTender(newTender).then(function () {
                    ModelService.get('Document', documentParams)
                        .then(function (data) {
                            document = data[0];
                            // Reload page to show added tenders
                            if ((document.due_amt == 0) && (sessionInfo.preferences.automatically_print_update_balanced_document) == 'true') {
                                scope.updateDocument(true);
                            } else {
                                $state.go($state.current, {}, {
                                    reload: true
                                })
                            }
                        }, function (error) {
                            NotificationService.addAlert("Cod. 005. " + error, 'Validación');
                        });
                }, function (error) {
                    NotificationService.addAlert("Cod. 004. " + error, 'Validación');
                });

            }, function (error) {
                NotificationService.addAlert("Cod. 003. " + error, 'Validación');
            });
        }


        function creditTransaction(MetodoPago) {
            console.log("CREDIT TRANSACTION");
            var take = (tender[0].mode.toUpperCase() == 'TAKE');
            var newTender = ModelService.create('Tender'); // create new tender object
            var myTenderType = tender[0].type;
            var myTenderName = tender_name;
            //Manejo manual del tipo y nombre de tender de cara al ProxyEniac
            switch (MetodoPago) {
                case "Tarjeta de Crédito":
                case "Tarjeta de Credito":
                    myTenderType = 2;
                    myTenderName = "Credit";
                    break;
                case "Tarjeta de Débito":
                case "Tarjeta de  Debito":
                    myTenderType = 2;
                    myTenderName = "Debit";
                    break;


            }

            //var path = take ? "payment" : "refund";
            if (take) {
                NotificationService.ajaxLoader($translate.instant('TDC'), $translate.instant('P-T'));

                var reqSettings = {
                    url: "/v1/rest/calltransbankintegrado",
                    method: "POST",
                    dataType: "json",
                    contentType: 'application/json',
                    params: {
                        "amount": TenderInfo.amount,
                        "tender_type": myTenderType,
                        "tender_name": myTenderName,
                        "SId": document_SID
                    },
                    headers: {
                        "accept": "application/json; charset=utf-8;",
                        "Access-Control-Allow-Origin": "*"
                    }
                };
                $http(reqSettings).then(function (response) {
                    try {
                        var payment = angular.fromJson(response.data);
                        if (!payment.code && !payment.ErrorCode && payment.OverallResult !== 'Failure' && response.status !== 501) {
                            if (payment.invc_sid == DocumentPersistedData.DocumentInformation.Sid) {
                                newTender.taken = TenderInfo.amount;
                                newTender.document_sid = document.sid; // set tender document sid                   
                                newTender.creditAuth = payment.authorization_code; // set authorization code based on return authcode 
                                newTender.authorization_code = payment.authorization_code;
                                newTender.eftdata0 = payment.datatarjeta;
                                //newTender.tender_type = ((payment.datatarjeta.split('~')[1] == 0) ? 2 : 2);
                                newTender.tender_type = tender[0].type;
                                newTender.tender_name = MetodoPago;

                                if (myTenderType == 2) {
                                    //newTender.tender_name = payment.datatarjeta.split('~')[13];
                                    /*switch (payment.datatarjeta.split('~')[13]) {
                                        case 'VI':
                                            newTender.tender_name = 'Visa';
                                            break;
                                        case 'AX':
                                            newTender.tender_name = 'AmEx';
                                            break;
                                        case 'DC':
                                            newTender.tender_name = 'Diners';
                                            break;
                                        default:
                                            newTender.tender_name = payment.datatarjeta.split('~')[13];
                                            break;
                                    }*/
                                    newTender.eftdata1 = payment.datatarjeta.split('~')[4];
                                    newTender.eftdata2 = payment.datatarjeta.split('~')[3];
                                    newTender.creditType = payment.datatarjeta.split('~')[13];
                                    //newTender.card_type_name = payment.datatarjeta.split('~')[3];
                                    newTender.card_type_name = MetodoPago;
                                    newTender.eftdata3 = payment.datatarjeta.split('~')[2]; //ultimos 4 digitos de la tarjeta
                                } else {
                                    //newTender.tender_name = "Debit";
                                    newTender.card_type_name = MetodoPago;
                                    newTender.eftdata2 = "Debito";
                                    newTender.eftdata3 = payment.datatarjeta.split('~')[12]; //ultimos 3 digitos de la cuenta
                                }
                                ModelService.get('Document', documentParams).then(function (data) {
                                    document = data[0];
                                    $(".modal").remove();
                                    $(".modal-backdrop").remove();
                                    document.addTender(newTender).then(function () { //add the tender to the document
                                        ModelService.get('Document', documentParams)
                                            .then(function (data) {
                                                document = data[0];
                                                // Reload page to show added tenders
                                                if ((document.due_amt == 0) && (sessionInfo.preferences.automatically_print_update_balanced_document) == 'true') {
                                                    scope.updateDocument(true);
                                                } else {
                                                    $state.go($state.current, {}, {
                                                        reload: true
                                                    })
                                                }
                                            }, function (error) {
                                                NotificationService.addAlert("Cod. 005. " + error, 'Validación');
                                            });
                                    }, function (error) {
                                        NotificationService.addAlert("Cod. 004. " + error, 'Validación');
                                    });
                                }, function (error) {
                                    NotificationService.addAlert("Cod. 003. " + error, 'Validación');
                                });
                            } else {
                                NotificationService.addAlert("No se obtuvo respuesta. Cod. 001", 'Validación');
                            }
                            $(".modal").remove();
                            $(".modal-backdrop").remove();
                        } else {
                            if (payment.OverallResult == 'Failure' && payment.CardPAN) {
                                printDeclinedReceipt(payment);
                            } else {
                                if (!payment.code) {
                                    NotificationService.addAlert("No se obtuvo respuesta. Cod. 002", 'Validación');
                                } else {
                                    console.log(payment.errormsg);
                                    if (payment.errorcode || response.statusText) { // if there is actual error text, show that otherwise show generic error
                                        NotificationService.addAlert(payment.exterrormsg, 'Validación');
                                    } else {
                                        NotificationService.addAlert('5283', 'Validación');
                                    }
                                }
                            }
                            ShopperDisplay.Redraw();
                            $(".modal").remove();
                            $(".modal-backdrop").remove();
                        }
                    } catch (err) {
                        $(".modal").remove();
                        $(".modal-backdrop").remove();
                        NotificationService.addAlert('Un error ha ocurrido en el proceso de registro del pago:' + err.message, 'Validación');

                    }

                }, function (response) {
                    $(".modal").remove();
                    $(".modal-backdrop").remove();
                    if (response.ErrorCode || response.ErrorText) { // if there is actual error text, show that otherwise show generic error
                        NotificationService.addAlert(response.ErrorText, 'Validación');
                    } else {
                        NotificationService.addAlert('5283', 'Validación');
                    }
                    ShopperDisplay.Redraw(); // redraw shopper display
                });
            } else {
                ppTransbankPaymentService.Initialize(DocumentPersistedData.DocumentInformation.Sid, angular.element('#RefundTenderList')[0].value.split(':')[1]).then(
                    function () {
                        //deferred.resolve();
                        console.log(new Date().getHours() + ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - servicio que reversa el pago ejecutado exitosamente");

                    },
                    function (error) {
                        //deferred.reject();
                        Toast.Error('Validación', 'Un error ha ocurrido en el proceso de reverso del pago: ' + err.message, null, true);

                    }
                );
            }
        }
		
		
		
		console.log("posTenderGive 4");

		var tipoDocumento = scope.document.pos_flag1.substring(0,2);

        //if (blnContinue && (tender[0].type == 0 || tender[0].type == 9 || tender[0].type == 10 || tender[0].type == 15)){
        if (blnContinue && (tender[0].type == 9 || tender[0].type == 10 || tender[0].type == 15)){
            if(tipoDocumento == "61"){
                NotificationService.addAlert('Solo puede usar la opción Devolución Casa Matriz o Efectivo', 'Validación');
                deferred.reject();
            }
        }
        console.log("posTenderGive 5");
        if (blnContinue && (tender[0].type == 11 || tender[0].type == 2)) {
			var MetodoPago ="";
            MetodoPago = angular.element('#creditType')[0].selectedOptions[0].innerText;
		
			var blnTCValida = false;
			scope.creditCardTypes.forEach(cc => {
			  if (cc.name == MetodoPago) {
				blnTCValida=true;
			  }
			});
			
			if (blnTCValida)
			{
				console.log("posTenderGive 5.1");
				if (tender[0].type == 2 && (MetodoPago != "Tarjeta de Debito" && MetodoPago != "Tarjeta de Credito" && MetodoPago != "Tarjeta de Crédito" && MetodoPago != "Tarjeta de Débito")){
                
					console.log("posTenderGive 6");
					if (MetodoPago =="Transferencias Bancarias" && angular.element('#creditAuth')[0].value=="")
						NotificationService.addAlert('Debe ingresar el Nro de Confirmación de la Transferencia', 'Validación');
					else
					{
						console.log("posTenderGive 7");
						if (MetodoPago=="Seleccionar...")
						{
							NotificationService.addAlert('Por favor seleccione el Medio de Pago a usar', 'Validación');
						}
						else
						{
							console.log("posTenderGive 8");
							if (tender[0].mode.toUpperCase() == 'TAKE') {
								if ((MetodoPago == "Devolucion Casa Matriz") || (MetodoPago == "Devolución Casa Matriz"))
								{
									NotificationService.addAlert('La forma de pago "Devolución Casa Matriz" solo puede usarse para devoluciones de dinero', 'Validación');
								}
								else{
									var saldoPendiente = 0;
									scope.document.tenders.forEach(t => {
										saldoPendiente += t.amount;
									});
									var MontoPagoTC=angular.element('#CreditCard')[0].value;
									var intMontoPagoTC= MontoPagoTC.replace('$', '').replace(',', '');

									if (parseFloat(intMontoPagoTC) > (scope.document.transaction_total_amt-saldoPendiente))
									{
										NotificationService.addAlert('No puede generar un Pago con este medio de pago por un monto mayor al total de la compra', 'Validación').then(function () {
											// exit the plugin and cancel tender process
											deferred.reject();
											return;
										});
									}
									else
									{
										ModelService.get('Document', documentParams).then(function (data) {
											// process credit card transaction without CED
											try {
												otrosMediosPagoNOTransbank(MetodoPago, TenderInfo);
											} catch (err) {
					
												NotificationService.addAlert('Un error ha ocurrido en el proceso de registro del pago:' + err.message, 'Validación');
					
											}
										});
									}
									
								}
								
								

								
								
							} else { //es give
								console.log("give");
								//var blnPuedeDevolverEnMercadoPagoOnline=false;
								var promiseA = null;
								//Verificar si es una NC que viene de una factuta o boleta de SHOPIFY o MULTIVENDE para permitir devolucio en MERCADO PALGO ONLINE
								var blnPuedeDevolverEnMercadoPagoOnline= MetodoPagoService.OrigenDevolucion(scope.document.pos_flag1.substring(0, 2), scope.document.ref_sale_sid,scope.document.comment1);
								
								blnPuedeDevolverEnMercadoPagoOnline.then(function(resultPuedeDevolverEnMercadoPagoOnline) { 
									if ((resultPuedeDevolverEnMercadoPagoOnline) && (MetodoPago != "Mercado Pago Online"))
									{
										NotificationService.addAlert('Solo pude usar la opción Mercado Pago Online como método de pago de la devolucion ya que el documento original viene de SHOPIFY o MULTIVENDE', 'Validación').then(function () {
											// exit the plugin and cancel tender process
											deferred.reject();
											return;
										});

									}
									else if (resultPuedeDevolverEnMercadoPagoOnline==false)
									{
										// TEKAPPY v1.6: en logica TIENDA, ECOMMERCE/MARKETPLACE/MITCHELLANDNESSS se registran como Casa Matriz sin nro. cuenta
										if ((MetodoPago == "Devolucion Casa Matriz") || (MetodoPago == "Devolución Casa Matriz") || (!TKP_esLogicaHQ() && TKP_esMedioEcommerce(MetodoPago))) {
											if (angular.element('#creditAuth')[0].value!="" || (!TKP_esLogicaHQ() && TKP_esMedioEcommerce(MetodoPago))){
												//deferred.resolve();
												//*******************CODIGO ENIAC**************************
												ModelService.get('Document', documentParams).then(function (data) {
													// process credit card transaction without CED
													try {
														otrosMediosPagoNOTransbank(MetodoPago, TenderInfo);
													} catch (err) {
						
														NotificationService.addAlert('Un error ha ocurrido en el proceso de registro del pago:' + err.message, 'Validación');
						
													}
												});
												//*********************************************************
											}
											else{
												NotificationService.addAlert('El nro de la cuenta es requerida', 'Validación');
											}
											
										} else {
                                            if(MetodoPago == "ECOMMERCE" || MetodoPago == "MARKETPLACE" || MetodoPago == "MITCHELLANDNESSS"){
                                                deferred.resolve();
                                                return
                                            }else{
                                                NotificationService.addAlert('Solo pude usar la opción Devolución Casa Matriz o Efectivo como método de pago', 'Validación').then(function () {
                                                    // exit the plugin and cancel tender process
                                                    deferred.reject();
                                                    return;
                                                });
                                            }
										}
									}
									else
									{
										if (angular.element('#creditAuth')[0].value!=""){
											ModelService.get('Document', documentParams).then(function (data) {
												// process credit card transaction without CED
												try {
													otrosMediosPagoNOTransbank(MetodoPago, TenderInfo);
												} catch (err) {
					
													NotificationService.addAlert('Un error ha ocurrido en el proceso de registro del pago:' + err.message, 'Validación');
					
												}
											});
										}
										else
										{
											NotificationService.addAlert('EL Nro de Autorizacion es requerido', 'Validación');
										}

										
									}

								});
									

								
								
								
								   
							   
								
								
							   
	 
							}
						}
					}

                
				} else {
					console.log("posTenderGive 9");
					if ((tender[0].mode.toUpperCase() == 'TAKE')) {

						//var MontoTomar= angular.element('#CreditCard')[0].value;
						//MontoTomar= MontoTomar.replace('$', '').replace(',', '');
						var saldoPendiente = 0;
						scope.document.tenders.forEach(t => {
							saldoPendiente += t.amount;
						});
						var MontoPagoTC=angular.element('#CreditCard')[0].value;
						var intMontoPagoTC= MontoPagoTC.replace('$', '').replace(',', '');

						if (parseFloat(intMontoPagoTC) > (scope.document.transaction_total_amt-saldoPendiente))
						{
							NotificationService.addAlert('No puede generar un Pago con Tarjeta por un monto mayor al total de la compra', 'Validación').then(function () {
								// exit the plugin and cancel tender process
								deferred.reject();
								return;
							});
						}
						else//else de validacion de monto
						{
							var TipoProcesamiento = (tender[0].type == 11) ? angular.element('#tipoProcesamientoDb')[0].value : angular.element('#tipoProcesamientoCr')[0].value;
							if (TipoProcesamiento == "IntegradoDb" || TipoProcesamiento == "IntegradoCr") {
		
								//Verify that the tender amount is not zero
								if (parseFloat(tender[0].amount) == 0) {
									// Throw error if amount is zero
									//'Amount must be greater than 0', 'Missing Amount'// Untranslated values for the message
									NotificationService.addAlert('2400', '2401').then(function () {
										// exit the plugin and cancel tender process
										deferred.reject();
										return;
									});
								} else {
									ModelService.get('Document', documentParams).then(function (data) {
										// process credit card transaction without CED
										try {
											creditTransaction(MetodoPago);
										} catch (err) {
											$(".modal").remove();
											$(".modal-backdrop").remove();
											NotificationService.addAlert('Un error ha ocurrido en el proceso de registro del pago:' + err.message, 'Validación');
		
										}
									});
								}
							} else {
		
								//valido si el tipo de procesamiento es manual para TDC
								if (TipoProcesamiento == "ManualCr") {
								var NroAutorizacion= angular.element('#creditAuth')[0].value;
								var NroTransaccion = angular.element('#card_number')[0].value;
								if (NroAutorizacion != "" &&  NroTransaccion !="")
								{
									var take = (tender[0].mode.toUpperCase() == 'TAKE');
									var path = take ? "payment" : "refund";
									var newTender = ModelService.create('Tender'); // create new tender object
									var currentDate = new Date();
									if (take) {
										newTender.taken = tender[0].amount;
									} else {
										newTender.given = tender[0].amount;
									}
									var strcreditType = angular.element('#creditType')[0].value.split(':')[1];
									newTender.document_sid = DocumentPersistedData.DocumentInformation.Sid; // set tender document sid                   
									newTender.creditAuth = angular.element('#creditAuth')[0].value; // set authorization code based on return authcode 
									newTender.authorization_code = angular.element('#creditAuth')[0].value;
									//newTender.eftdata0 = "1" + "~" + 0 + "~" + angular.element('#customCardNumber')[0].value + "~" + strcreditType + "~" + angular.element('#customCardNumberQuote')[0].value + "~~" + angular.element('#creditAuth')[0].value + "~" + tender[0].amount + "~~~" + currentDate.getDate() + "~" + currentDate.getHours() + currentDate.getMinutes() + currentDate.getSeconds() + "~~" + strcreditType + "~";;
									newTender.eftdata0 = "1" + "~" + 0 + "~0000~" + strcreditType + "~1~~" + angular.element('#creditAuth')[0].value + "~" + tender[0].amount + "~~~" + currentDate.getDate() + "~" + currentDate.getHours() + currentDate.getMinutes() + currentDate.getSeconds() + "~~" + strcreditType + "~";
									newTender.tender_type = 2;
									//newTender.tender_name = strcreditType;
					newTender.tender_name = MetodoPago;
									newTender.creditType = strcreditType;
									//newTender.card_number = angular.element('#customCardNumber')[0].value;
									newTender.card_number = NroTransaccion;
									//newTender.card_type_name = CreditCardTypes.getPrismPrintName(strcreditType);
									newTender.card_type_name = MetodoPago;
		
									ModelService.get('Document', documentParams).then(function (data) {
										document = data[0];
										document.addTender(newTender).then(function () { //add the tender to the document
											ModelService.get('Document', documentParams)
												.then(function (data) {
													document = data[0];
													// Reload page to show added tenders
													if ((document.due_amt == 0) && (sessionInfo.preferences.automatically_print_update_balanced_document) == 'true') {
														scope.updateDocument(true);
													} else {
														$state.go($state.current, {}, {
															reload: true
														})
													}
												}, function (error) {
													NotificationService.addAlert("Cod. 006. " + error, 'Validación');
												});
										}, function (error) {
											NotificationService.addAlert("Cod. 007. " + error, 'Validación');
										});
									}, function (error) {
										NotificationService.addAlert("Cod. 008. " + error, 'Validación');
									});
		
									//lblResultadoTarjeta = "1" + "~" + strTipoVenta + "~" + txtNumeroTarjeta + "~" + cbTipoTarjeta + "~" + txtCantidadCuotas + "~" + txtMontoCuota + "~" + txtNumeroAutorizacion + "~" + txtMonto + "~~~" + strFecha + "~" + strHora + "~~" + cbTipoTarjeta + "~";
		
							}
							else
							{
								NotificationService.addAlert("Falta completar el Nro de Autorización y/o Nro Transacción", 'Validación');
							}
								} else {
									// exit the plugin and process the tender normally in Prism
									deferred.resolve();
								}
							}

						}
						

						

					} else {//si s give
						console.log("posTenderGive 10");
						if ((MetodoPago == "Devolucion Casa Matriz") || (MetodoPago == "Devolución Casa Matriz")) {
							NotificationService.addAlert('Solo pude usar la opción Devolucion Casa Matriz o Efectivo como método de pago', 'Validación').then(function () {
								// exit the plugin and cancel tender process
								deferred.reject();
								return;
							});
						}else{
							deferred.resolve();
						}	

					}
				}

			}
			else
			{
				NotificationService.addAlert('El metodo de pago seleccionado ' + MetodoPago + " no esta en la lista permitida.", 'Validación');
				deferred.reject();
			}
			
        } else {


            if (!blnContinue || tender[0].type < 0) {
                NotificationService.addAlert('Por favor, revise la configuracion de los campos requeridos para el medio de pago o contacte a soporte', 'Validación');

            } else {
                // exit the plugin and process the tender normally in Prism
                deferred.resolve();
            }
        }
        
        

        return deferred.promise;
    }
);

ButtonHooksManager.addHandler(['before_posTenderVoidPayment', 'before_posTenderVoidChange'],
    function ($http, $rootScope, HookEvent, $q, DocumentPersistedData, ModelService,
        $translate, ResourceNotificationService, NotificationService, Toast, Transaction, $stateParams, modalppTBConfirmService, ExternalDataService, $state) {
        console.log("HANDLER - Refund");
        var deferred = $q.defer();
        $rootScope.hookEvent = HookEvent;
        //to access the button access the target property of HookEvent
        var activatingButton = $rootScope.hookEvent.target;
        scope = ExternalDataService.scope;
        var documentParams = {
            sid: DocumentPersistedData.DocumentInformation.Sid,
            cols: '*'
        };

        function SolicitarTBConfirm(scope, $q, esManual) {
            var deferredPP = $q.defer();
            var promisePP = deferredPP.promise;
            if (esManual) {
                var modalOptions = {
                    closeButtonText: 'Cancelar',
                    actionButtonText: 'Continuar',
                    headerText: 'Solicitud de Tipo de Procesamiento de la anulación'
                };

                modalppTBConfirmService.showModal({}, modalOptions)
                    .then(function (resultContinuar) {
                        arrResultContinuar = resultContinuar.split(';');
                        if (arrResultContinuar[0] == "Si") {
                            var tipoProcesamientoAn = arrResultContinuar[1];
                            if (tipoProcesamientoAn == "IntegradoAn") {
                                tipoProcesamientoAn = tipoProcesamientoAn + "~" + arrResultContinuar[2];
                            }
                            deferredPP.resolve(tipoProcesamientoAn);
                        } else {
                            deferredPP.reject("No");
                        }
                    })
                    .catch(function (error) {
                        deferredPP.reject(error);
                    });
            } else {
                deferredPP.resolve("IntegradoAn");
            }
            return promisePP;
        }




        ModelService.get('Tender', {
            document_sid: Transaction.Document.active.sid ? Transaction.Document.active.sid : $stateParams.document_sid,
            cols: '*',
            filter: (activatingButton.id.indexOf('voidTakeTender') > -1) ? '(taken,ne,0)' : '(given,ne,0)'
        }).then(function (data) {
            var id = activatingButton.id.substring(14);
            var tender = data[id];
            if (
                activatingButton.id.indexOf('voidGiveTender') > -1 &&
                tender.given > 0 &&
                TKP_bloqueaAnulacionVuelto(tender)   // TEKAPPY v1.6: regla HQ o TIENDA segun LOGICA_MEDIOS_PAGO
            ) {
                Toast.Warning('2920', 'La Anulación de Transbank no puede ser eliminada');
                deferred.reject();
            } else if (
                tender.tender_type === 2 ||
                tender.tender_type === 11
            ) {
                // checks to see if transaction was generated by an EFT provider and has a valid ID from the provider
                if (tender.eftdata0.length > 0) {
                    var esManual = tender.eftdata0.split('~')[0] == "1";
                    var tipoProcesamientoAn = '';
                    var numeroOperacion = '';
                    try {
                        SolicitarTBConfirm(scope, $q, esManual)
                            .then(function (dataReturn) {
                                var tempSplit = dataReturn.split('~');
                                tipoProcesamientoAn = tempSplit[0];
                                numeroOperacion = tempSplit[1];
                                if (tipoProcesamientoAn == "IntegradoAn") {
                                    API.myvoidTransaction('refund', $http, DocumentPersistedData, $translate, NotificationService, ResourceNotificationService, deferred, tender, scope, $state, ModelService, Transaction, numeroOperacion);
                                } else {
                                    // if it isn't an EFT transaction continue with Prisms normal removal process
                                    deferred.resolve();
                                }
                            })
                            .catch(function (err) {
                                if (err != "No") {
                                    ResourceNotificationService.showError($translate.instant('Validación'), err);
                                }
                            });
                    } catch (err) {
                        ResourceNotificationService.showError($translate.instant('Validación'), err);
                    }

                } else {
                    // if it isn't an EFT transaction continue with Prisms normal removal process
                    deferred.resolve();
                }
            } else {
                deferred.resolve();
            }

        });

        //return the deferred promise
        return deferred.promise;
    });