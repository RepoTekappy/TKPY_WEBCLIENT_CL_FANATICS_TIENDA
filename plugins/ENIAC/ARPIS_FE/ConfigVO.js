/*
 * TEKAPPY v1.5 (unificado CD/Fexpro): en traspasos, si REPORTUSER.TKP_CONFIGURACION_PRISM.CONFIGURACION_CD = 'S' se aplica la logica CD (sin guia).
* V1.0
* ButtonHook corre antes de Print/Update del voucher
* Procesa las devoluciones de los voucher
* Envia DTE 52 (Guia de despacho electronica) a ARPIS
*/

ButtonHooksManager.addHandler(['before_recvUpdateOnly', 'before_recvPrintUpdate'],
	function($q, $uibModal, SharedData, ModelService,ModelService2, NotificationService, ExternalDataService, $http, Toast,VouControlMain,Toast,SlipControlMain,modalService,$log) {
		var DocType = '';
		var deferred = $q.defer();
		var sharedData = SharedData;
		scope = ExternalDataService.scope;
		
		
		// Voucher return
		if (sharedData.receiving.voucher.info.voutype == 1)
		{
			VouControlMain.CheckIfDocHaveMaxItem(sharedData.receiving.voucher.info.sid,'I').then(function(resultado){
			if (resultado==false)
			{
				DocType = '52';
				var VOGeneralConfig = '';
				ModelService.get('Customization', {
					filter: 'name,eq,EniacProxy_SAMCL',
					cols: 'configuration'
				}).then(function(config) {
					if (config.length > 0)
					{
						VOGeneralConfig = config[0].configuration;
						var custom = angular.fromJson(VOGeneralConfig);
						var strRUT = custom.RUTEMPRESA_FISCAL;
						var strURL = custom.URL_ARPIS_FE;
						var strACTECO = custom.ACTECO;
						var strRznSocial = custom.RZNSOCIAL;
						var strGiroEmisor = custom.GIROEMISOR;
						var reqValidateFoliosRest = {
							url: "/v1/rest/CALLCREATEGD",
							method: "POST",
							dataType: "json",
							data: { "TipoDoc":DocType, "RUT":strRUT, "SID":sharedData.receiving.voucher.info.sid, "URL_ARPIS":strURL, "auth-session":sessionStorage.getItem("PRISMAUTH"),
							"ACTECO":strACTECO, "RZNSOCIAL":strRznSocial, "GIROEMISOR":strGiroEmisor },
							headers: { "accept":"text/json; charset=ISO-8859-1;", "auth-session":sessionStorage.getItem("PRISMAUTH")}
						};
						
						//log
						waitingDialog.show('Iniciando Proceso de Notificaci\u00F3n de  Documento Electr\u00F3nico');

						
						$http(reqValidateFoliosRest).then(function(responseValVoucher)
						{
							//log 
							
							if (responseValVoucher.status == 200)
							{
								var dataResponseValVoucher = responseValVoucher.data;
								var respStatus = dataResponseValVoucher.split(String.fromCharCode(165))[0].split(':')[1];
								
								if (respStatus == 0)
								{
									var FolioNo = dataResponseValVoucher.split(String.fromCharCode(165))[1].split(':')[1];
									var Comment2 = dataResponseValVoucher.split(String.fromCharCode(165))[2].split(':')[1];
									var TED = "";
									try
									{
										TED = dataResponseValVoucher.substring(dataResponseValVoucher.indexOf("TED:")+4);
									}
									catch {}
									sharedData.receiving.voucher.info.trackingno = FolioNo;
									sharedData.receiving.voucher.info.comment2 = Comment2;
									if (TED.length>255)
									{
										sharedData.receiving.voucher.info.note = TED.substring(0, 255);
										var TEDPENDIND = TED.substring(255);
										if (TEDPENDIND.length>255)
										{
											sharedData.receiving.voucher.info.approvnotes = TEDPENDIND.substring(0, 255);
											TEDPENDIND=TEDPENDIND.substring(255);

											if (TEDPENDIND.length>200)
											{
												sharedData.receiving.voucher.info.vendacctno = TEDPENDIND.substring(0, 200);
												TEDPENDIND=TEDPENDIND.substring(200);

												if (TEDPENDIND.length>0)
												{
													if (TEDPENDIND.length>30)
													{
														sharedData.receiving.voucher.info.reviewnote = TEDPENDIND.substring(0, 30);
														sharedData.receiving.voucher.info.custom0 = TEDPENDIND.substring(30);
													}
													else
													sharedData.receiving.voucher.info.reviewnote = TEDPENDIND;
													    

													
												}
													
												
											}
											else
												sharedData.receiving.voucher.info.vendacctno = TEDPENDIND;

										}
										else
											sharedData.receiving.voucher.info.approvnotes = TEDPENDIND;
									}
									else
										sharedData.receiving.voucher.info.note = TED;
										
									
									setTimeout(function () { waitingDialog.hide(); }, 0);
									
									deferred.resolve();
									Toast.Success('Guia de Despacho generada exitósamente. Tracking No: ' + FolioNo);
								}
								else
								{
									setTimeout(function () { waitingDialog.hide(); }, 0);
									var msgStatus = dataResponseValVoucher.split(String.fromCharCode(165))[1].split(':')[1];
									Toast.Error('No se pudo generar la Guia de Despacho', 'Status: ' + msgStatus);
									deferred.reject(); 
								}
								
								
							}
							else{
								setTimeout(function () { waitingDialog.hide(); }, 0);
								Toast.Error('Comunicación','Error de comunicación con el EniacProxyApp: Estatus ' + responseValVoucher.status + ", " + responseValVoucher.statusText);
								deferred.reject();
							}
							
						})
					}
				});
				
			}
			else
				{
				console.log('Maximo numero de lineas'); 
				Toast.Error('Validacion','Se ha exedido el maximo numero de lineas en el documento Max:'+ sessionStorage.getItem("PFCONTROL_MAXLINEOT") + '. Elimine las que estan de más para poder procesar.');
				//deferred.resolve();
				deferred.reject(); 
			 }
			}).catch(function(err){
				console.log(err); 
				Toast.Error('Error','Error:' + err);
				deferred.reject();
			});
		}
		else
		{
			var infoRec = sharedData.receiving.voucher.recvitem;
			
			var showNotification = false;
			

			ModelService2.get('Receiving', { sid: sharedData.receiving.voucher.info.sid, cols: 'sid,AsnNo,slipflag' })
			.then(function(vouAsn)
				{
					if (vouAsn[0].slipflag==0)//VOUCHER DE ASN
					{
						// //if ((vouAsn[0].asnno!=null) && (vouAsn[0].asnno!=''))//Para permitir solo recepcionar si viene de un ASN
						// if (true) //Se levanta requerimiento para que siempre permita pasar
						// {

							// var MensajeASN="Hay diferencias  entre la cantidad original y la cantidad escaneada.<br>";
							// MensajeASN = MensajeASN +  "Se dará entrada solo a lo escaneado si las unidades recibidas son menor o igual a lo enviado.<br>";
							// MensajeASN = MensajeASN +  "Si hay sobrantes, solo se recibirá las unidades originalmente enviadas. <br>";
							// MensajeASN = MensajeASN +  "Las diferencias serán notificadas por correo para su regularización a traves de otra guía.<br>"; 
							// MensajeASN = MensajeASN +  "¿Desea continuar?. A continuación las discrepancias.<br><br>";
							// MensajeASN = MensajeASN +  "<center><table border='1'><tr><tr><td align='center' style='background-color:black;color:white'>ALU</td><td align='center' style='background-color:black;color:white'>Enviado</td><td align='center' style='background-color:black;color:white'>Escaneado</td><td align='center' style='background-color:black;color:white'>Diferencia</td></tr>";

							// var modalOptions = {
								// closeButtonText : 'NO',
								// actionButtonText : 'SI',
								// bodyText : MensajeASN,
								// headerText : "Confirmar Recepcion de CD a Tienda"					
							// };	

							
				
							// for(var i=0; i<infoRec.length; i++){
				
								// if (infoRec[i].qty != infoRec[i].origqty) {
									// var intDiferencia = infoRec[i].qty- infoRec[i].origqty;
									// modalOptions.bodyText=modalOptions.bodyText + " <tr><td >"  + infoRec[i].alu + "</td><td align='center'>" + infoRec[i].origqty + "</td><td align='center'>" + infoRec[i].qty  + "</td><td align='center'>";
									// if (intDiferencia>0)
										// modalOptions.bodyText=modalOptions.bodyText + "+ " + intDiferencia  + "</td></tr>";
									// else
										// modalOptions.bodyText=modalOptions.bodyText + "- " + intDiferencia*-1  + "</td></tr>";
									// showNotification = true;
								// }
							// }
							// modalOptions.bodyText=modalOptions.bodyText + " </table></center>";
				
							// if(showNotification){
				
								// modalService.showModal({}, modalOptions).then(function (confirm) {
				
									// if (confirm=="Si")  {
										
										// ModelService2.get('Receiving', { sid: sharedData.receiving.voucher.info.sid, cols: 'sid,rowversion,recvitem.*' })
										// .then(function(voucherDoc)
										// {
											// var vou = voucherDoc[0];
											// var blnContinuar=true;
											// var blnActualizacionTotal=false;
											// var i=0;
											// var ResultArr=[];
											// var TotalUpdateEnviados=0;
											// var TotalUpdateExitoso=0;
				
											// if (vou.recvitem.length>0)
											// {
												// var promiseArr=[];
												// do
												// {
				
													// //var ResultUpdateItem="";
													// vou.recvitem[i].itemnote1=vou.recvitem[i].qty;
													// TotalUpdateEnviados=TotalUpdateEnviados+1;

													// //if (vou.recvitem[i].qty > vou.recvitem[i].origqty)
													// if (vou.recvitem[i].qty != vou.recvitem[i].origqty)
													// {
														
														// promiseArr.push(VouControlMain.UpdateItem(vou.sid,vou.recvitem[i]).then(function(resultado){
															// if (resultado==true)
															// {
																// TotalUpdateExitoso=TotalUpdateExitoso+1;
																// if (TotalUpdateEnviados==TotalUpdateExitoso)
																// {
																	// Toast.Success('Recepción procesada exitósamente');
																	// deferred.resolve(true);
																// }
																	
				
															// }	
															// else
															// {
																// Toast.Error('Actualizacion','Error 1: No se pudo procesar la Recepción por problemas en la actualización de los items');
																// deferred.reject();
															// }
				
														// }));
				
													// }
													// else
													// {
														// TotalUpdateExitoso=TotalUpdateExitoso+1;
														// if ((vou.recvitem.length <=i+1) && (TotalUpdateEnviados==TotalUpdateExitoso)){
															// Toast.Success('Recepción procesada exitósamente');
															// deferred.resolve(true);
														// }
													// }
													// i=i+1;
				
													// if (vou.recvitem.length <=i){
														// blnContinuar=false;
													// }
				
												// }while(blnContinuar==true);
				
												
												// $q.all([promiseArr.promise]).then(function(ResultUpdateItem){
													// return ResultUpdateItem;
													
												// });
											// }
											// else
											// {
												// Toast.Error('Consulta','Error: No se encontro ninguna linea en la Recepción');
												// deferred.reject();
											// }
				
				
				
				
				
										// },function(error)
										// {
											// Toast.Error('Consulta','Error:'+ error.statusTex);
											// deferred.reject();
										// });
										
										
									// }
									// else {
										// deferred.reject();
									// }
				
								// });
				
							// }
							// else
							// {
								// Toast.Success('Recepción procesada exitósamente');
								// deferred.resolve();
							// }
						// }
						// else
						// {
							// Toast.Error('Validación','Error: No puede generar una Recepción de mercancia sin un ASN asociado.');
							// deferred.reject();
						// }
						
						Toast.Success('Recepción procesada exitósamente');
						deferred.resolve(true);
					}
					else{ //VOUCHER SLIP
						// var lstItemsToSLIP="";

						// var MensajeSLIP="Hay diferencias  entre la cantidad enviada y la cantidad escaneada.<br>";
						// MensajeSLIP = MensajeSLIP + "Este voucher se recepcionará con el 100% de unidades enviadas y se generará una transferencia a la tienda Origen para sacar las unidades  que NO RECIBIERON de su inventario.<br>";
						// MensajeSLIP = MensajeSLIP + "Esta discrepancia en la recepción será notificada por correo para su regularización.<br>";
						// MensajeSLIP = MensajeSLIP + "¿Desea continuar?. A continuación las discrepancias:<br><br>";
						// MensajeSLIP = MensajeSLIP + "<center><table><tr><td align='center' style='background-color:black;color:white'>ALU</td><td align='center' style='background-color:black;color:white'>Enviado</td><td align='center' style='background-color:black;color:white'>Escaneado</td><td align='center' style='background-color:black;color:white'>Diferencia</td></tr>";

						// var modalOptions = {
								// closeButtonText : 'NO',
								// actionButtonText : 'SI',
								// bodyText : MensajeSLIP,
								// headerText : "Confirmar Recepcion de Transferencia entre Tienda"					
							// };	

						// for(var i=0; i<infoRec.length; i++){
				
							// if (infoRec[i].qty != infoRec[i].origqty) {
								// var intDiferencia = infoRec[i].qty- infoRec[i].origqty;
								// modalOptions.bodyText=modalOptions.bodyText + " <tr><td >"  + infoRec[i].alu + "</td><td align='center'>" + infoRec[i].origqty + "</td><td align='center'>" + infoRec[i].qty  + "</td><td align='center'>";
								// if (intDiferencia>0)
									// modalOptions.bodyText=modalOptions.bodyText + "+ " + intDiferencia  + "</td></tr>";
								// else
									// modalOptions.bodyText=modalOptions.bodyText + "- " + intDiferencia*-1  + "</td></tr>";
								
								
								// showNotification = true;

								// if (infoRec[i].qty < infoRec[i].origqty)
								// {
									// var cantidadItemsDevolver= infoRec[i].origqty-infoRec[i].qty;
									// lstItemsToSLIP= lstItemsToSLIP + infoRec[i].itemsid + '|' + cantidadItemsDevolver + ';';
								// }
							// }
						// }
						// modalOptions.bodyText=modalOptions.bodyText + " </table></center>";
						// if(showNotification){
							// modalService.showModal({}, modalOptions).then(function (confirm) {
				
									// if (confirm=="Si")  {
										
										// waitingDialog.show('Generando Recepcion y Transferencia de retorno con Discrepancias');
										
										// ModelService2.get('Receiving', { sid: sharedData.receiving.voucher.info.sid, cols: 'sid,rowversion,recvitem.*' })
										// .then(function(voucherDoc)
										// {
											// var vou = voucherDoc[0];
											// var blnContinuar=true;
											// var blnActualizacionTotal=false;
											// var i=0;
											// var ResultArr=[];
											// var TotalUpdateEnviados=0;
											// var TotalUpdateExitoso=0;
				
											// if (vou.recvitem.length>0)
											// {
												// var promiseArr=[];
												// do
												// {
				
													// //var ResultUpdateItem="";
													// vou.recvitem[i].itemnote1=vou.recvitem[i].qty;
													// TotalUpdateEnviados=TotalUpdateEnviados+1;

													// if (vou.recvitem[i].qty != vou.recvitem[i].origqty)//Varia de la Recepcion de ASN porque para Transferencias se debe recibir el 100% de lo enviado
													// {
														
														// promiseArr.push(VouControlMain.UpdateItem(vou.sid,vou.recvitem[i]).then(function(resultado){
															// if (resultado==true)
															// {
																// TotalUpdateExitoso=TotalUpdateExitoso+1;
																// if (TotalUpdateEnviados==TotalUpdateExitoso)
																// {
																	
																	// if (lstItemsToSLIP!=""){
																		// /*
																		// lstItemsToSLIP=lstItemsToSLIP.substring(0,lstItemsToSLIP.length-1);
																		// //Se genera la transferencia
																		// SlipControlMain.CreateSLIP(lstItemsToSLIP,sharedData.receiving.voucher.info.storesid, sharedData.receiving.voucher.info.sbssid,sharedData.receiving.voucher.info.slipstoresid,sharedData.receiving.voucher.info.trackingno).then(function(resultadoSLIP){
																			// if (resultadoSLIP)
																			// {
																				// Toast.Success('Recepción procesada exitósamente');
																				// deferred.resolve(true);
																			// }
																			// else{
																				// Toast.Error('Creacion Transferencia','Error 1: No se pudo procesar la Recepción por que no se pudo crear la Transferencia con los Items no recibidos');
																				// deferred.reject();
																			// }

																			
																		// });
																		// */
																		// lstItemsToSLIP=lstItemsToSLIP.substring(0,lstItemsToSLIP.length-1);
																		
																		// var reqCreateSLIP = {
																		// url: "/v1/rest/CALLCREATESLIP",
																		// method: "POST",
																		// dataType: "json",
																		// data: {"ITEMS_TO_SLIP":lstItemsToSLIP, "STORE_SID":sharedData.receiving.voucher.info.storesid, "SBS_SID":sharedData.receiving.voucher.info.sbssid, "SLIP_STORE_SID":sharedData.receiving.voucher.info.slipstoresid, "TRACKING_NO":sharedData.receiving.voucher.info.trackingno},
																		// headers: { "accept":"text/json; charset=ISO-8859-1;", "auth-session":sessionStorage.getItem("PRISMAUTH")}
																		// };
																		
																		// $log.log( new Date().getHours()+ ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - Enviando a Crear SLIP de DISCREPANCIA");
																		
																		// $http(reqCreateSLIP).then(function(resCreateSLIP)
																		// {
																			// if (resCreateSLIP.status == 200) 
																			// {
																				// var dataResponse = resCreateSLIP.data;
																				// var respStatus = dataResponse.split(String.fromCharCode(165))[0].split(':')[1];
																				// if (respStatus == "0")
																				// {
																					// setTimeout(function () { waitingDialog.hide(); }, 0);
																					// Toast.Success('Recepción procesada exitósamente');
																					// deferred.resolve(true);
																				// }
																				// else
																				// {
																					// setTimeout(function () { waitingDialog.hide(); }, 0);
																					// var msgStatus = dataResponse.split(String.fromCharCode(165))[1].split(':')[1];
																					
																					// Toast.Error('No se pudo generar la transferencia de DISCREPANCIA.', 'Error: ' + respStatus + ', Mensaje: ' + msgStatus);
																					// deferred.reject();
																					
																				// }
																			// }
																			// else
																			// {
																				// setTimeout(function () { waitingDialog.hide(); }, 0);
																				// Toast.Error('Comunicación','Error de comunicación con el EniacProxyApp, No se pudo crear la Transferencia de la Discrepancia: Estatus. ' + resCreateSLIP.status + ", " + resCreateSLIP.statusText);
																				// deferred.reject();
																			// }
																		// },  function(errorLogin)
																		// {
																			// setTimeout(function () { waitingDialog.hide(); }, 0);
																			// if (errorLogin.status=="555")//ERROR DEL PROXYAPP
																			// {    
																				// Toast.Error('Comunicación','Error 555 de comunicación con el EniacProxyApp.');
																				// deferred.reject();
																			// }
																			// else if (errorLogin.status=="501")//ERROR DEL PROXYAPP
																			// {
																				// Toast.Error('Comunicación',' No hay comunicación con la aplicación EniacProxyApp. Por favor cierre el PRISM Proxy y la aplicación EniacProxyApp y vuelva a iniciar.');
																				// deferred.reject();
																			// }
																			// else
																			// {		
																				// Toast.Error('Comunicación',"ERROR: " + errorLogin.statusTex);
																				// deferred.reject();
																			// }
																		// });
																	// }
																	// else{
																		// setTimeout(function () { waitingDialog.hide(); }, 0);
																		// Toast.Success('Recepción procesada exitósamente');
																		// deferred.resolve(true);
																	// }
																	
																		
																	
																	
																// }
																	
				
															// }	
															// else
															// {
																// setTimeout(function () { waitingDialog.hide(); }, 0);
																// Toast.Error('Actualizacion','Error 1: No se pudo procesar la Recepción por problemas en la actualización de los items');
																// deferred.reject();
															// }
				
														// }));
				
													// }
													// else
													// {
														// TotalUpdateExitoso=TotalUpdateExitoso+1;
														// if ((vou.recvitem.length <=i+1) && (TotalUpdateEnviados==TotalUpdateExitoso)){
															// setTimeout(function () { waitingDialog.hide(); }, 0);
															// Toast.Success('Recepción procesada exitósamente');
															// deferred.resolve(true);
														// }
													// }
													// i=i+1;
				
													// if (vou.recvitem.length <=i){
														// blnContinuar=false;
													// }
				
												// }while(blnContinuar==true);
				
												
												// $q.all([promiseArr.promise]).then(function(ResultUpdateItem){
													// return ResultUpdateItem;
													
												// });
											// }
											// else
											// {
												// setTimeout(function () { waitingDialog.hide(); }, 0);
												// Toast.Error('Consulta','Error: No se encontro ninguna linea en la Recepción');
												// deferred.reject();
											// }
				

										// },function(error)
										// {
											// setTimeout(function () { waitingDialog.hide(); }, 0);
											// Toast.Error('Consulta','Error:'+ error.statusTex);
											// deferred.reject();
										// });

								// }
								// else {
									// deferred.reject();
								// }
							// });
						// }
						// else
						// {
							// Toast.Success('Recepción procesada exitósamente');
							// deferred.resolve();
						// }
						
						Toast.Success('Recepción procesada exitósamente');
						deferred.resolve();
					}
					
				});

			
		}
		return deferred.promise;
			
	});
	
	ButtonHooksManager.addHandler(['before_slipUpdateOnly', 'before_slipPrintUpdate'],
	function($q, $uibModal, TransferSlip, SharedData, ModelService, ModelService2, ExternalDataService, $http, Toast,SlipControlMain) {
		var DocType = '';
		var deferred = $q.defer();
		var sharedData = SharedData;
		scope = ExternalDataService.scope;
		
		function updateVoucher(scope, $q, Folio, Comment2, status, TED)
		{
			var deferred = $q.defer();
			var promise = deferred.promise;
		   
			ModelService.get('Receiving', { sid: sharedData.receiving.voucher.info.sid })
			.then(function(voucherDoc)
			{
				scope.document = voucherDoc[0];
				if (Comment2 != "")
					scope.document.comment2 = Comment2;
				if (Folio != "")
				{
					scope.document.tracking_number = Folio;
					scope.document.fiscal_document_number = Folio;
				}
				if (status != "")
					scope.document.status = status;
				if (TED != "")
					scope.document.approvnotes = TED;
				scope.document.save().then(function(data)
					{
						deferred.resolve(true);
					});
			}, function(){
				deferred.reject('');
			});
		   
		return promise;
				      
		}
		
		// Transfer Slip
		//if (TransferSlip.slip.sid == "")//TEMPORAL
		if (TransferSlip.slip.sid != "")
		{
			//Validar si el From Store es Distinto al To Store
			
			if (TransferSlip.slip.instoresid != TransferSlip.slip.outstoresid)
			{
				//VALIDAR SI TIENE LA CANTIDAD DE LINEAS PERMITIDAS
				// ===== TEKAPPY: CONFIGURACION DE TRASPASOS (v1.5) =====
				// Logica CON guia de despacho (comportamiento Fexpro). Se ejecuta solo si la configuracion lo indica.
				var procesarConGuia = function () {

					SlipControlMain.CheckIfDocHaveMaxItem(TransferSlip.slip.sid,'F').then(function(resultado){
						if (resultado==false)
						{
							DocType = '52';
							var VOGeneralConfig = '';
							ModelService.get('Customization', {
								filter: 'name,eq,EniacProxy_SAMCL',
								cols: 'configuration'
							}).then(function(config) {
								if (config.length > 0)
								{
									VOGeneralConfig = config[0].configuration;
									var custom = angular.fromJson(VOGeneralConfig);
									var strRUT = custom.RUTEMPRESA_FISCAL;
									var strURL = custom.URL_ARPIS_FE;
									var strACTECO = custom.ACTECO;
									var strRznSocial = custom.RZNSOCIAL;
									var strGiroEmisor = custom.GIROEMISOR;
									var reqValidateFoliosRest = {
										url: "/v1/rest/CALLDTEVYVTRANSFER2",
										method: "POST",
										dataType: "json",
										data: {  "documentID":TransferSlip.slip.sid},
										headers: { "accept":"text/json; charset=ISO-8859-1;", "auth-session":sessionStorage.getItem("PRISMAUTH")}
									};
								
									//log
									waitingDialog.show('Iniciando Proceso de Notificaci\u00F3n de  Documento Electr\u00F3nico');
								
									$http(reqValidateFoliosRest).then(function(responseValSlip)
									{
										//log 
									
										if (responseValSlip.status == 200)
										{
											var dataResponseValSlip = responseValSlip.data;
											var responseDTE;

											try
											{
												// Dependiendo de la version de Angular/$http, data puede venir
												// como objeto JSON o como texto JSON. Soportamos ambos casos.
												responseDTE = (typeof dataResponseValSlip === "string")
													? JSON.parse(dataResponseValSlip)
													: dataResponseValSlip;
											}
											catch (e)
											{
												setTimeout(function () { waitingDialog.hide(); }, 0);
												Toast.Error('No se pudo generar el Slip Transfer', 'Respuesta invalida del servicio CALLDTEVYVTRANSFER2.');
												deferred.reject('Respuesta invalida de CALLDTEVYVTRANSFER2');
												return;
											}

											var respStatus = responseDTE.Estatus;
										
											if (String(respStatus) === "0")
											{
												var FolioNo = responseDTE.FolioNo || "";
												var Comment2 = responseDTE.MsgEstatus || "";
												var TED = responseDTE.TED || "";
												//TransferSlip.trackingno = FolioNo;
												//TransferSlip.slipcomment = Comment2;
												//HACER UPDATE EN PRISM
												//UPDATE ITEMLINE 1 WITH TED
												SlipControlMain.UpdateSlipItem(TransferSlip.slip.sid,1,TED).then(function(resultadoUpdate){
													ModelService2.get('Transferslip', { sid: TransferSlip.slip.sid, cols: '*' })
													.then(function (slipDoc) {
														var slip = slipDoc[0];
														slip.trackingno = FolioNo;
														slip.note = Comment2;

													

														slip.save();

														ModelService2.get('Transferslip', { sid: TransferSlip.slip.sid, cols: '*' })
															.then(function (slipDoc) {
																setTimeout(function () { waitingDialog.hide(); }, 0);
																deferred.resolve();
																Toast.Success('Guia de Despacho generada exitósamente. Tracking No: ' + FolioNo);
															});

														},
														function () {
															setTimeout(function () { waitingDialog.hide(); }, 0);
															deferred.reject('Error actualizando la informaciÃ³n del Slip.');
														});
												//sharedData.receiving.voucher.info.approvnotes = TED;
												});


											
											
											}
											else
											{
												setTimeout(function () { waitingDialog.hide(); }, 0);
												var msgStatus = responseDTE.MsgEstatus || 'Error desconocido al generar la Guia de Despacho';
												Toast.Error('No se pudo generar el Slip Transfer', 'Estatus: ' + respStatus + ', Mensaje: ' + msgStatus);
												deferred.reject(msgStatus);
											}
										
										
										}
										else
										{
											setTimeout(function () { waitingDialog.hide(); }, 0);
											Toast.Error('Comunicación','Error de comunicación con el EniacProxyApp: Estatus ' + responseValSlip.status + ", " + responseValSlip.statusText);
											deferred.reject();
										}
									},  function(errorLogin)
													{
														setTimeout(function () { waitingDialog.hide(); }, 0);
														if (errorLogin.status=="555")//ERROR DEL PROXYAPP
														{    
															Toast.Error('Comunicación','Error 555 de comunicación con el EniacProxyApp.');
															deferred.reject();
														}
														else if (errorLogin.status=="501")//ERROR DEL PROXYAPP
														{
															Toast.Error('Comunicación',' No hay comunicación con la aplicación EniacProxyApp. Por favor cierre el PRISM Proxy y la aplicación EniacProxyApp y vuelva a iniciar.');
															deferred.reject();
														}
														else
														{		
															Toast.Error('Comunicación',"ERROR: " + errorLogin.statusTex);
															deferred.reject();
														}
													})
													.catch(function(err){
														Toast.Error('Comunicación',"ERROR: " + err.statusTex);
														deferred.reject();
													});
								}
							});
						}
						else
							{
						console.log('Maximo numero de lineas'); 
						Toast.Error('Validacion','Se ha exedido el maximo numero de lineas en el documento Max:'+ sessionStorage.getItem("PFCONTROL_MAXLINEOT") + '. Elimine las que estan de más para poder procesar.' );
						//d.resolve();
						deferred.reject(); 
					 }
					}).catch(function(err){
						console.log(err); 
						Toast.Error('Error','Error:' + err);
						deferred.reject();
					});
				};

				// Logica SIN guia (comportamiento CD): opcionalmente valida maximo de lineas y guarda sin emitir DTE.
				var procesarSinGuia = function (validaMaxLineas) {
					if (!validaMaxLineas) {
						deferred.resolve();
						Toast.Success('Transferencia generada exitósamente.');
						return;
					}
					SlipControlMain.CheckIfDocHaveMaxItem(TransferSlip.slip.sid,'F').then(function(resultado){
						if (resultado==false) {
							deferred.resolve();
							Toast.Success('Transferencia generada exitósamente.');
						} else {
							Toast.Error('Validacion','Se ha exedido el maximo numero de lineas en el documento Max:'+ sessionStorage.getItem("PFCONTROL_MAXLINEOT") + '. Elimine las que estan de más para poder procesar.' );
							deferred.reject();
						}
					}).catch(function(err){
						console.log(err);
						Toast.Error('Error','Error:' + err);
						deferred.reject();
					});
				};

				// Lee REPORTUSER.TKP_CONFIGURACION_PRISM (NOMBRE_CONFIGURACION = 'CONFIGURACION_CD') via Api.php.
				//   VALOR 'S' + ACTIVO 1 -> logica CD (sin guia, sin validar lineas)
				//   VALOR 'N', inactiva o sin fila -> logica normal (con guia)
				//   Error de consulta -> logica normal (con guia) + aviso
				$http({
					url: "/api-arpis/Api.php?url=getConfiguracionPrism",
					method: "POST",
					params: { "nombre": "CONFIGURACION_CD" },
					headers: { "accept": "application/json; charset=utf-8;" }
				}).then(function (resp) {
					var cfg = angular.fromJson(resp.data) || {};
					console.log('CONFIGURACION_CD', cfg);
					if (cfg.estado !== 'ok') { throw new Error(cfg.msg || 'respuesta invalida'); }
					if (cfg.existe && cfg.activo == 1 && String(cfg.valor || '').toUpperCase() === 'S') {
						procesarSinGuia(false);   // logica CD
					} else {
						procesarConGuia();        // logica normal
					}
				}).catch(function (err) {
					console.log('No se pudo leer CONFIGURACION_CD, se usa la logica normal (con guia)', err);
					Toast.Warning('Configuración de traspasos', 'No se pudo leer CONFIGURACION_CD; se emitirá la guía de despacho (lógica normal).');
					procesarConGuia();
				});
				// ===== FIN TEKAPPY: CONFIGURACION DE TRASPASOS =====
			}
			else
			{
				Toast.Error('Validacion','La tienda origen debe ser distinta a la tienda destino' );
				deferred.reject();
			}
			
			
			
			
		}
		//else{//TEMPORAL
		//	deferred.resolve();
		//}	
		return deferred.promise;
			
	});
			
var AfterSaveSlipVouCtrl = ['ModelEvent', function(ModelEvent) {
	
	var handlerAfter = function($q, Receiving){
        var d = $q.defer();
        console.log('Receiving End Save');

        //change the first_name of the customer after it is saved
        //customer.first_name = 'John';

        d.resolve();
        return d.promise;
    };

ModelEvent.addListener('Receiving', 'onAfterSave', handlerAfter);
}];
 window.angular.module('AfterSaveSlipVouCtrl', AfterSaveSlipVouCtrl);		
			
			
			
			