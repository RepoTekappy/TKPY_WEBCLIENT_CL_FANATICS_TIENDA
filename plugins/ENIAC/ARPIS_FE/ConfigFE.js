/**
 * V.1.0
 * ButtonHook corre antes de Print/Update de Document
 * Procesa de forma especial los documentReturn
 * Para enviar DTE a ARPIS
 */
ButtonHooksManager.addHandler(['before_navPosTenderUpdateOnly','before_navPosTenderPrintUpdate'],
  function($q,$log,$uibModal, ExternalDataService,ModelService,$http, Toast,modalNCReqInfService,PrintersService,ModelService2,alertService) {
	var deferred = $q.defer();
	var NroCopia=1;

	scope = ExternalDataService.scope; 

	switch(scope.document.pos_flag1.substring(0,2))
	{
		case "33": DocType='33';
									blnNotificar=true;
					
									break;
		case "39":     DocType='39';
									blnNotificar=true;
					
									break;
		case "61":     DocType='61';
									blnNotificar=true;
									
									break;
		case "30": 		DocType='00';
									blnNotificar=false;
									break;
		case "35": 		DocType='00';
										blnNotificar=false;
										break;
	}
	
	function updateInvoice(scope, $q, Folio, Comment1, Comment2, status, TED, URLPDF)
	{
		var deferred = $q.defer();
		var promise = deferred.promise;
		
		ModelService.get('Document', { sid: scope.document.sid })
		.then(function(invoiceDoc)
		{
			scope.document = invoiceDoc[0];
			if (Comment1 != "")
			{
				if (scope.document.comment1=='')
					scope.document.comment1 = Comment1;
			}
				
			if (Comment2 != "")
				scope.document.comment2 = 'RP';
				//scope.document.comment2 = Comment2;
			if (Folio != "")
			{
				scope.document.tracking_number = Folio;
				scope.document.fiscal_document_number = Folio;
			}
			if (status != "")
				scope.document.status = status;
			if (TED != "")
				scope.document.udf_clob1 = TED;
			
			scope.document.save().then(function(data)
			{
				deferred.resolve(true);
			});
		}, function(){deferred.reject('');
		});
		
		return promise;
					
		}
		
	function SearchInfoOriginalDocument(scope,$q,invc_sid){
		var deferredOD = $q.defer();
		var promiseOD= deferredOD.promise;
		var headers;
		var incluirColCentral;
		if (scope.prefs.centrals_returns_enabled) {
			headers = {'Centrals-Mode': 'Primary'};
			incluirColCentral=',from_centrals';
		}
		$log.log( new Date().getHours()+ ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - Buscando Info Doc Original en PRISM");

		ModelService.get('Document', { 
			cols:'tracking_number,POS_flag1,CREATED_DATETIME,store_code,workstation_number'+ incluirColCentral ,
			filter: 'sid,eq,'+invc_sid
		}, headers).then(function(invoiceDocOD){
			if (invoiceDocOD.length==0)
			{
				$log.log( new Date().getHours()+ ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - No encontro Info Doc Original SID:" + invc_sid);

				deferredOD.reject('Error buscando el documento original de la Nota de Cr\u00E9dito. No se encontro');
				
			}
			else
			{
				var invcOriginal = invoiceDocOD[0];
				var TipoDocOrig=invcOriginal.pos_flag1.substring(0,2);
				$log.log( new Date().getHours()+ ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - Encontro Info Doc Original SID:" + invc_sid + ", Tipo Doc Orig:" + TipoDocOrig +  ", Tienda:" + invcOriginal.store_code + ", Folio:" + invcOriginal.tracking_number +  ", Fecha:" + invcOriginal.created_datetime);
				var dateSinHora= invcOriginal.created_datetime.replace('T',' ').split(' ')[0];
				$log.log( new Date().getHours()+ ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - fecha sin hora:" + dateSinHora);
				//var dateDoc = new Date(dateSinHora);

				//dateDoc = new Date(dateSinHora.split('/')[2]+'-'+dateSinHora.split('/')[1]+'-'+dateSinHora.split('/')[0]);

				//var dateDocFormated= dateDoc.getFullYear() +'-' + (dateDoc.getMonth()+1).toString().padStart(2, "0") +'-' + dateDoc.getDate().toString().padStart(2, "0");
				var dateDocFormated="";
				var dateDocFormatedV9="";
				var caractersplit="";
				if (dateSinHora.indexOf("-")>0)//Hora com -
					caractersplit="-";
				else
					caractersplit="/";

				
				if (dateSinHora.split(caractersplit)[2].length==4)//la fecha viene con el año al final
				{
					dateDocFormated= dateSinHora.split(caractersplit)[2] +'-' + dateSinHora.split(caractersplit)[1].padStart(2, "0") +'-' + dateSinHora.split(caractersplit)[0].padStart(2, "0");
					dateDocFormatedV9= dateSinHora.split(caractersplit)[0].padStart(2, "0")  +'/' + dateSinHora.split(caractersplit)[1].padStart(2, "0") +'/' + dateSinHora.split(caractersplit)[2];
				}
				else
				{
					dateDocFormated= dateSinHora.split(caractersplit)[0] +'-' + dateSinHora.split(caractersplit)[1].padStart(2, "0") +'-' + dateSinHora.split('-')[2].padStart(2, "0");
					dateDocFormatedV9= dateSinHora.split(caractersplit)[2].padStart(2, "0")  +'/' + dateSinHora.split(caractersplit)[1].padStart(2, "0") +'/' + dateSinHora.split('-')[0];
				}
					
				
				
				

				$log.log( new Date().getHours()+ ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - Despues de Formatear fecha:" + dateDocFormated);
				//var dateDocFormatedV9= (dateDoc.getMonth()+1).toString().padStart(2, "0")  +'/' + dateDoc.getDate().toString().padStart(2, "0") + '/' + dateDoc.getFullYear();

				

				//var result = TipoDocOrig+String.fromCharCode(165)+invcOriginal.tracking_number+String.fromCharCode(165)+dateDocFormated+String.fromCharCode(165)+invcOriginal.pos_flag1+String.fromCharCode(165)+invcOriginal.store_code+String.fromCharCode(165)+invcOriginal.workstation_number+String.fromCharCode(165)+dateDocFormatedV9; 
				var result = TipoDocOrig+";"+invcOriginal.tracking_number+";"+dateDocFormated+";"+invcOriginal.pos_flag1+";"+invcOriginal.store_code+";"+invcOriginal.workstation_number+";"+dateDocFormatedV9;
				deferredOD.resolve(result);
			}
		},function(){deferredOD.reject('Error buscando el documento original de la Nota de Cr\u00E9dito');});

	return promiseOD;
	}

	function ValidateIfReqInfoDocOriginal(scope,$q,DocType){
		var deferredIDO= $q.defer();
		var promiseIDO= deferredIDO.promise;

		if (DocType=='61') //VERIFICAR SI TIENE INFO DEL DOC ORIGINAL
		{
			
			if (scope.document.ref_sale_sid == "")
			{
				if (scope.document.comment1!='')//ES UNA DEVOLUCION DE IRS
				{
					//REF;39 BOLETA ELECT;2884667;1;121;18/07/2023;MPOnline
					Comment1=scope.document.comment1;
					//39;546;2023-07-18;39 BOLETA ELECT;;;07/18/2023
					var fechaFormatoAnoMesDia= Comment1.split(';')[5].split('/')[2] + '-' + Comment1.split(';')[5].split('/')[1]  + '-' + Comment1.split(';')[5].split('/')[0] 
					deferredIDO.resolve(Comment1.split(';')[1].substring(0,2)+ ";"+ Comment1.split(';')[2]+ ";"+fechaFormatoAnoMesDia+ ";"+ Comment1.split(';')[1]+ ";"+Comment1.split(';')[4]+ ";"+Comment1.split(';')[3]+ ";"+Comment1.split(';')[5]);
				}
				else//NO ES UNA DEVOLUCION DE IRS
				{
						var modalOptions = {
						closeButtonText: 'Cancelar',
						actionButtonText: 'Continuar',
						headerText: 'Solicitud de informaci\u00F3n adicional Nota de Cr\u00E9dito',
						bodyText1: 'Esta Nota de Cr\u00E9dito no posee los datos de la Factura Original. Por favor complete los siguientes datos. ' 
					};
					
					modalNCReqInfService.showModal({}, modalOptions)
					.then(function (resultContinuar) {
						if (resultContinuar.split(';')[0]=="Si") 
						{
							var dateDocOrig = new Date(resultContinuar.split(';')[3]);
							var dateDocFormated= dateDocOrig.getFullYear() +'-' + (dateDocOrig.getMonth()+1).toString().padStart(2, "0") +'-' + dateDocOrig.getDate().toString().padStart(2, "0");
							var dateDocFormatedV9= (dateDocOrig.getMonth()+1).toString().padStart(2, "0")  +'/' + dateDocOrig.getDate().toString().padStart(2, "0") + '/' + dateDocOrig.getFullYear();
							
							//39;546;2023-07-18;39 BOLETA ELECT;;;07/18/2023
							infoFCOriginalNC =  resultContinuar.split(';')[2].substring(0,2)+";"+resultContinuar.split(';')[1]+";"+dateDocFormated+";"+resultContinuar.split(';')[2]+";"+";"+";"+dateDocFormatedV9; 
							Comment1 = "REF:" + resultContinuar.split(';')[2] + ";"+resultContinuar.split(';')[1] + ";;;" + dateDocFormatedV9;
							deferredIDO.resolve(infoFCOriginalNC);
						}
						else
						{
							deferredIDO.reject("No");
						}
					});
				}
				
				
			}
			else
			{
					SearchInfoOriginalDocument(scope,$q, scope.document.ref_sale_sid)
				.then(function(dataReturn){
					//Comment1 ="REF:" + dataReturn.split(String.fromCharCode(165))[3] + ";"+dataReturn.split(String.fromCharCode(165))[1] + ";" + dataReturn.split(String.fromCharCode(165))[5] + ";" + dataReturn.split(String.fromCharCode(165))[4] + ";" + dataReturn.split(String.fromCharCode(165))[6];
					//Comment1 ="REF:39 BOLETA ELECT;1028;1;001;16/02/2023
					Comment1 ="REF:" + dataReturn.split(';')[3] + ";"+dataReturn.split(';')[1] + ";" + dataReturn.split(';')[5] + ";" + dataReturn.split(';')[4] + ";" + dataReturn.split(';')[6];
					deferredIDO.resolve(dataReturn); //"39;1028;16-02-2023;39 BOLETA ELECT;001;1;16/02/2023"
						

				})
				.catch(function(err){
					deferredIDO.reject(err);
					
					
				});
			}
			
			
		}
		else
			deferredIDO.resolve("");
		
		return promiseIDO;
	}

	function updateDocFacturando(sid){
		var reqValidateRest = {
			url: "/api-arpis/Api.php?url=updateDocFacturandoJS",
			method: "POST",
			dataType: "json",
			contentType: 'application/json',
			params: {
				"sid": sid,
			},
			headers: {
				"accept": "application/json; charset=utf-8;"
			}
		};
		
		$http(reqValidateRest);

	}
		
	
	//alert('Tipo Documento: ' + scope.document.pos_flag1);
	//Toast.Success('Facturación Electrónica', scope.document.pos_flag1 + ' generada exitosamente: ');
	//Toast.Error('Facturación Electrónica','No se pudo actualizar el documento en PRISM con la información Fiscal.');
	
	if (blnNotificar == true){
		console.log("Inicia proceso de validacion");	
		ModelService.get('Document', { sid: scope.document.sid }).then(async function(invoiceDoc){
			console.log("se encontro el sid del documento");	
			scope.document = invoiceDoc[0];
			if(scope.document.tracking_number != null && scope.document.tracking_number != "" && scope.document.tracking_number != undefined){
				$(".modal").remove();
				$(".modal-backdrop").remove();   
				setTimeout(function () { waitingDialog.hide(); }, 0);
				var reqValidateRest = {
					url: "/api-arpis/Api.php?url=updateDocFacturandoJS",
					method: "POST",
					dataType: "json",
					contentType: 'application/json',
					params: {
						"sid": scope.document.sid,
					},
					headers: {
						"accept": "application/json; charset=utf-8;"
					}
				};
				
				$http(reqValidateRest);
				console.log("Este sid tiene el tracking_no = "+scope.document.tracking_number);
				Toast.Warning('Documento.', 'Status: Reimprimiendo, Mensaje: Este documento ya tiene el DTE '+scope.document.tracking_number+' generado por lo que se enviara a reimprimir');
				deferred.resolve();
				
			}else{

				var reqValidateRest = {
					url: "/api-arpis/Api.php?url=getDocFacturando",
					method: "POST",
					dataType: "json",
					contentType: 'application/json',
					params: {
						"sid": scope.document.sid,
					},
					headers: {
						"accept": "application/json; charset=utf-8;"
					}
				};
				
				var respuesta = await $http(reqValidateRest);

				var pasoValidación = false;
				if (respuesta.status == 200) {
					var dataResponsec = angular.fromJson(respuesta.data);
					var mensaje = dataResponsec.msg;
					var respStatus = dataResponsec.status;
					console.log("voy a validar")
					console.log(respStatus);
					if(respStatus == "ok"){
						if(mensaje == "ok"){
							$(".modal").remove();
							$(".modal-backdrop").remove();
							setTimeout(function () { waitingDialog.hide(); }, 0);
							var reqValidateRest = {
								url: "/api-arpis/Api.php?url=updateDocFacturandoJS",
								method: "POST",
								dataType: "json",
								contentType: 'application/json',
								params: {
									"sid": scope.document.sid,
								},
								headers: {
									"accept": "application/json; charset=utf-8;"
								}
							};
							
							$http(reqValidateRest);
							Toast.Warning('Documento.', 'Status: Reimprimiendo, Mensaje: Este documento ya tiene el DTE generado por lo que se enviara a reimprimir');
							deferred.resolve();
						}else{
							pasoValidación = true;
						}
						
					}else{
						$(".modal").remove();
						$(".modal-backdrop").remove();
						setTimeout(function () { waitingDialog.hide(); }, 0);
						Toast.Error('Error consultando validación del documento.', mensaje);	
						deferred.reject();		
					}

				}else{
					var dataResponsec = angular.fromJson(respuesta.data);
					var mensaje = dataResponsec.msg;
					$(".modal").remove();
					$(".modal-backdrop").remove();
					setTimeout(function () { waitingDialog.hide(); }, 0);
					Toast.Error('Error consultando validación del documento.', 'Mensaje: ' + mensaje);
				}

				if(pasoValidación){
					console.log("se inicia proceso de facturacion");	

						waitingDialog.show('Iniciando Proceso de Notificaci\u00F3n de  Documento Electr\u00F3nico');   // <-- NUEVO
						
							try{
								var reqUploadSettings = {
										url: "/v1/rest/CALLDTEVYV2",
										method: "POST",
										dataType: "json",
										data: { "documentID": scope.document.sid },
										headers: { "accept": "text/json; charset=utf-8;", "auth-session": sessionStorage.getItem("PRISMAUTH") }
								}; 
								$http(reqUploadSettings).then(async function (responseUpload) {

									await $http(reqValidateRest);
									console.log(responseUpload);
									if (responseUpload.status == 200) {
										var respuesta = JSON.parse(responseUpload.data);
										console.log(respuesta);
										if (respuesta.Estatus == "0") {
											var FolioNo = respuesta.FolioNo;
											var TED = atob(respuesta.TED);
											var Coment1 = respuesta.comment1;
														updateInvoice(scope, $q, FolioNo, Coment1, "RP", "", TED,"")
														.then(async function(resultUpdate)
														{
															if (resultUpdate === true)
															{
																var reqValidateRest = {
																	url: "/api-arpis/Api.php?url=updateDocFacturandoJS",
																	method: "POST",
																	dataType: "json",
																	contentType: 'application/json',
																	params: {
																		"sid": scope.document.sid,
																	},
																	headers: {
																		"accept": "application/json; charset=utf-8;"
																	}
																};
																await $http(reqValidateRest);
																//$(".modal").remove();
																//$(".modal-backdrop").remove();
																setTimeout(function () { waitingDialog.hide(); }, 0);

 
																if (DocType=='61')
																	Toast.Success('Nota de Credito Generada y Firmada Exitosamente. Numero de Folio: ' + FolioNo);
																if (DocType=='33')
																	Toast.Success('Factura Generada y Firmada Exitosamente. Numero de Folio: ' + FolioNo);
																if (DocType=='39')
																	Toast.Success('Boleta Generada y Firmada Exitosamente. Numero de Folio: ' + FolioNo);
																deferred.resolve();
																	//PrintersService.Print(Impresora, FolioNo,NroCopia, true, 'document', scope.document.sid,DisenoImp).then(function(data){
																	//$log.log('Impresion realizada');                                                            
																	//deferred.resolve();
																	//}).catch(function(err){
																	//	$log.log(err);
																	//	Toast.Error('Error al imprimir');
																		//deferred.resolve();
																	//});
 
 
																//deferred.resolve();
															}
															else
															{
																var Error1 = '';
																var Error2 = '';
																setTimeout(function () { waitingDialog.hide(); }, 0);
 
																try {
																	Error1 = 'Falla en actualizacion del Folio';
																	Error2 = '';
																} catch (error) {}
																var modalOptions = {
																	closeButtonText: 'Cerrar',
																	headerText: 'Error',
																	bodyText1: Error1,
																	bodyText2: Error2
																};
																alertService.showModal({}, modalOptions)
																.then(function(result) {
																	$(".modal").remove();
																	$(".modal-backdrop").remove();
																	deferred.reject();
																});
															}
														})
														.catch(function(err) {
															setTimeout(function () { waitingDialog.hide(); }, 0);
															var modalOptions555 = {
																closeButtonText: 'Cerrar',
																headerText: 'Error',
																bodyText1: 'Error: ' + err,
																bodyText2: ''
															};
															alertService.showModal({}, modalOptions555)
															.then(function(result) {
																$(".modal").remove();
																$(".modal-backdrop").remove();
																deferred.reject();
															});
														});										
											
										}
										else {
										var Error1 = '';
										var Error2 = '';

										try {
											Error1 = 'Documento no autorizado, c\u00F3digo de error ' + respuesta.Estatus;
											Error2 = respuesta.MsgEstatus ;
										} catch (error) { }

										var modalOptions = {
											closeButtonText: 'Cerrar',
											headerText: 'Error',
											bodyText1: Error1,
											bodyText2: Error2
										};
										$(".modal").remove();
										$(".modal-backdrop").remove();
										setTimeout(function () { waitingDialog.hide(); }, 0);
										alertService.showModal({}, modalOptions)
											.then(function (result) {
												deferred.reject();
											});
										}

									}
									else//estatuscode != 200
									{
											if (responseUpload.status == 501)
											{
												setTimeout(function () { waitingDialog.hide(); }, 0);

												var modalOptions555 = {
												closeButtonText: 'Cerrar',
												headerText: 'Error',
												bodyText1: 'Error: No hay comunicacion con la aplicacion Proxy. Por favor reinicie el Proxy.',
												bodyText2: ''
												};
												setTimeout(function () { waitingDialog.hide(); }, 0);
												$(".modal").remove();
												$(".modal-backdrop").remove();
												alertService.showModal({}, modalOptions555)
												.then(function (result) {
													deferred.reject();
												}); 
											}
											else
											{
											var modalOptions = {
												closeButtonText: 'Cerrar',
												headerText: 'Error',
												bodyText1: 'Documento no autorizado: ' + dataUpload.split(String.fromCharCode(165))[1].split(':')[1],
												bodyText2: ''
											};
											console.log("4");
											setTimeout(function () { waitingDialog.hide(); }, 0);
											$(".modal").remove();
											$(".modal-backdrop").remove();
											alertService.showModal({}, modalOptions)
												.then(function (result) {
													deferred.reject();
												});
											}


									}

								}, function (errorLogin) {
									if (errorLogin.status == "555")
									{
										setTimeout(function () { waitingDialog.hide(); }, 0);

										var modalOptions555 = {
											closeButtonText: 'Cerrar',
											headerText: 'Error',
											bodyText1: 'Error: ' + errorLogin.data,
											bodyText2: ''
										};
										setTimeout(function () { waitingDialog.hide(); }, 0);
										$(".modal").remove();
											$(".modal-backdrop").remove();
										alertService.showModal({}, modalOptions555)
											.then(function (result) {
												deferred.reject();
											});
									}
									else if (errorLogin.status == "501")
									{
										setTimeout(function () { waitingDialog.hide(); }, 0);

										var modalOptions555 = {
											closeButtonText: 'Cerrar',
											headerText: 'Error',
											bodyText1: 'Error: No hay comunicacion con la aplicacion Proxy. Por favor reinicie el Proxy.',
											bodyText2: ''
										};
										setTimeout(function () { waitingDialog.hide(); }, 0);
										$(".modal").remove();
											$(".modal-backdrop").remove();
										alertService.showModal({}, modalOptions555)
											.then(function (result) {
												deferred.reject();
											});
									}
									else {
										setTimeout(function () { waitingDialog.hide(); }, 0);
										var modalOptions555 = {
											closeButtonText: 'Cerrar',
											headerText: 'Error',
											bodyText1: 'Error: ' + errorLogin.statusTex,
											bodyText2: ''
										};
										setTimeout(function () { waitingDialog.hide(); }, 0);
										$(".modal").remove();
											$(".modal-backdrop").remove();
										alertService.showModal({}, modalOptions555)
											.then(function (result) {
												deferred.reject();
											});
									}
								});
							}catch (error) { 
								setTimeout(function () { waitingDialog.hide(); }, 0);
									var modalOptions555 = {
										closeButtonText: 'Cerrar',
										headerText: 'Error',
										bodyText1: 'No es posible comunicarse con el Proxy',
										bodyText2: ''
									};
									setTimeout(function () { waitingDialog.hide(); }, 0);
									$(".modal").remove();
										$(".modal-backdrop").remove();
									alertService.showModal({}, modalOptions555)
										.then(function (result) {
											deferred.reject();
										});
							}
				}

			}	
		},function(){
			setTimeout(function () { waitingDialog.hide(); }, 0);
			deferred.reject('Error actualizando la informaci\u00F3n del documento');
		});
	}
	else
	{
		deferred.resolve();
	}
						

  	return deferred.promise;
  }

);