//***V.1.0***
prismApp.controller("DepositCtrl", ["$http", "$q", "$log","$scope", "modalDepositService","Toast","DepositService","$window","ModelService","prismSessionInfo", function ($http, $q, $log,$scope, modalDepositService,Toast,DepositService,$window,ModelService,prismSessionInfo) {
    var loadedItems = [];
    var promises = [];

    $scope.NroDeposito="";
	
	


    $scope.CreateDeposit =  function (SID,CloseDrawerEventSID,storeSID,montoCierre) {
        var d = $q.defer();
        var filtroStore = {
            cols: "*",
            filter: "sid,eq," +storeSID ,
          };

        ModelService.get("Store",filtroStore).then(function(st) {
			
            DefaultAccount = st[0].udf3_string;
			montoCierre="";
			
			 try {
				 
				 var reqAPIARPIS = {
					url: '/api-arpis/Api.php?url=getEfectivo&sid='+SID,
					method: "POST",
					dataType: "json",
					contentType: 'application/json',
					headers: {
					"accept": "application/json; charset=utf-8;"
					}
					}; 
					
					$http(reqAPIARPIS).then((response) => {
							montoCierre =  response.data[0].EFECTIVO;
							if (montoCierre=="")
								montoCierre="0";
							
							//var TotalCierre = montoCierre - montoDejar;

							//if (!isNaN(montoCierre))  // Verificar si es un número válido
							//   montoCierre = montoCierre.toLocaleString('es-CL', { style: 'currency', currency: 'CLP' });
							//else
							//    montoCierre = "0".toLocaleString('es-CL', { style: 'currency', currency: 'CLP' });

							var modalOptions = {
								closeButtonText : 'Cancelar',
								actionButtonText : 'Guardar',
								bodyText1 : '',
								Cuenta: DefaultAccount,
								MontoCierre: montoCierre,
								headerText : "Registrar Depósito"					
							};	

							modalDepositService.showModal({}, modalOptions).then(function (confirm){
								
								var Respuesta = confirm.split(';')[0];
								var Deposito = confirm.split(';')[1];
								var BankName = confirm.split(';')[2];
								var CuentaDep = confirm.split(';')[3];
								var SucursalDep= confirm.split(';')[4];
								var MontoDep= confirm.split(';')[5];
								var Observacion= confirm.split(';')[6];
								var ZOUTSID = SID;
								var today = new Date();
								var date = today.getDate().toString().padStart(2,'0')+'-'+(today.getMonth()+1).toString().padStart(2,'0')+'-'+today.getFullYear();
								var time = today.getHours().toString().padStart(2,'0') + ":" + today.getMinutes().toString().padStart(2,'0') + ":" + today.getSeconds().toString().padStart(2,'0');
								var dateTime = date+' '+time;
								var FechaCargaDepsoito= dateTime;
								var USER = "";
								if (Deposito!=undefined)
								{
									if (Deposito.length>29)
									Deposito=Deposito.substring(0,29);
								}
								if (BankName!=undefined)
								{
									if (BankName.length>29)
									BankName=BankName.substring(0,29);    
								}
								
								if (MontoDep!=undefined)
									var MontoDepNum= parseFloat(MontoDep.replace(/[^0-9.-]+/g,""));
								else
									var MontoDepNum=parseFloat(0);
								
								
					
								try {
									USER = JSON.parse(sessionStorage.getItem("session")).employeename;
								} catch (error) {}
							   
								if (Respuesta=='Si'){
									var filtros = {
										cols: "*",
										filter: "sid,eq," +CloseDrawerEventSID ,
									  };
									ModelService.get("DrawerEvent",filtros).then(function(de) {
										var reqPUTDrawerEvent = {
											url: "/v1/rest/drawerevent/"+CloseDrawerEventSID+"?filter=row_version,eq,"+de[0].row_version,
											method: "PUT",
											dataType: "json",
											data: [{"custom1":Deposito,"custom2":BankName,"custom0":SID,"custom3":USER,"custom4":FechaCargaDepsoito,"custom5":CuentaDep,"custom6":SucursalDep,"custom7":Observacion,"custom8":MontoDepNum}],
											headers: { "accept":"text/json; charset=ISO-8859-1;", "auth-session":sessionStorage.getItem("PRISMAUTH")}
											};
											$http(reqPUTDrawerEvent).then(function(responseDeposit){
												if (responseDeposit.status == 200)
												{
													Toast.Success('Deposito registrado exitosamente');
													d.resolve();
													$window.location.reload();
												}
												else
												{
													Toast.Error('Deposito','Error, no pudo cargarse el depósito: ' + responseDeposit.status + ", " + responseDeposit.statusText);
													deferred.reject();
												}
											});
					
									});
					
								}
								else
								{
									d.reject();
								}
							}); 
							
					});
					

				
				
				
				
				
				
				
				
			} catch (error) {
				console.error("Error tratamdo de buscar el monto en efectivo calculado por API /api-arpis/Api.php", error);
				Toast.Error('Deposito','Error, No es posible consultar el monto en efectivo para el deposito: ' + error);
				d.reject();
			}
				
			
        });//ModelService.get("Store",filtroStore)
        

        
        
        return d.promise;
    };
    $scope.GETDEPOSIT = function (SID) {
        if (loadedItems.includes(SID)) {
            $q.all(promises)
            .then(function(results) {
              return results;
            })
            .catch(function(error) {
                return "";
            }); 
        }
        else
        {
            loadedItems.push(SID);
            var promise = DepositService.GetDeposit(SID);
            promises.push(promise);
            //return  DepositService.GetDeposit(SID);
            
        }   
        
 
    };
    
  

}]);