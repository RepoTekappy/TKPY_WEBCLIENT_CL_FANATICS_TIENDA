/*ButtonHooksManager.addHandler(['before_posTransactionTenderTransaction','before_posTransactionCash', 'before_posTransactionCreditCard','before_posTransactionCentralGiftCard','before_posTransactionGiftCertificate'],
    function(ModalSolicitudCoordenadasService,$q, alertService,DocumentPersistedData, NotificationService, $uibModal,$http, Templates, ModelService,$rootScope,HookEvent) {
        var deferred = $q.defer();
		
		var docParams = {
	   			sid: DocumentPersistedData.DocumentInformation.Sid,
			cols: '*'
		  };
	   
		ModelService.get('Document', docParams).then(function(data){
				dataDoc = data[0]
				
				if ((dataDoc.pos_flag1.substring(0, 2)=='61') && (dataDoc.ref_sale_sid.length === 0) && (dataDoc.comment1.length === 0))
				{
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
					ModalSolicitudCoordenadasService.showModal({}, modalOptions).then
					(function (result) 
						{ 
							if(result == 'Error'){
								var modalOptions = {
									  closeButtonText: 'Cerrar',
									   headerText: 'Error',
									   bodyText1: 'Las coordenadas ingresadas no son validas.',
									   bodyText2: ''
								   };
								   $(".modal").remove();
								   $(".modal-backdrop").remove();
								   setTimeout(function () { waitingDialog.hide(); }, 0);
								   alertService.showModal({}, modalOptions)
									   .then(function (result) {
										   deferred.reject();
									   });
								
							}else{	
								if(result == 'No'){
									deferred.reject();
								}else{
									var reqUploadSettings = {
												url: "/api-arpis/Api.php?url=getCoordenadas",
												method: "POST",
												dataType: "json",
												contentType: 'application/json',
												params: {
													"json": result,
													"tienda": dataDoc.store_number,
													"opcion": "NC",
												},
											   headers: {
													"accept": "application/json; charset=utf-8;"
												}
									}; 
									$http(reqUploadSettings).then(function (responseUpload) {
										var respuesta = responseUpload.data;
										console.log(respuesta) ;
										if (respuesta.estado == "error") {
											var modalOptions555 = {
											   closeButtonText: 'Cerrar',
											   headerText: 'Error',
											   bodyText1: 'Error: '+respuesta.msg,
											   bodyText2: ''
											};
											setTimeout(function () { waitingDialog.hide(); }, 0);
											alertService.showModal({}, modalOptions555)
											   .then(function (result) {
												   deferred.reject();
											   });
										}else{
											if(respuesta[0].ESTADO == "0"){
												var modalOptions555 = {
												   closeButtonText: 'Cerrar',
												   headerText: 'Error',
												   bodyText1: 'Las coordenadas ingresadas no son validas',
												   bodyText2: ''
												};
												setTimeout(function () { waitingDialog.hide(); }, 0);
												alertService.showModal({}, modalOptions555)
												   .then(function (result) {
													   deferred.reject();
												   });
											}else{
												console.log("estamos OK");
												deferred.resolve();
											}			
										}											
									}, function (error) {		
										var modalOptions555 = {
										   closeButtonText: 'Cerrar',
										   headerText: 'Error',
										   bodyText1: 'Error: No fue posible conectarse con servidor de validaciones',
										   bodyText2: ''
										};
										setTimeout(function () { waitingDialog.hide(); }, 0);
										alertService.showModal({}, modalOptions555)
										   .then(function (result) {
											   deferred.reject();
										   });
									
									});
									
								}	
							}
						}
					);
				}	else{
					deferred.resolve();
				}	
		});	
        return deferred.promise;
    }
);
*/