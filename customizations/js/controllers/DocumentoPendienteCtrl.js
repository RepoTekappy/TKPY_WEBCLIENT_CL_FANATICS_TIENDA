prismApp.controller("DocumentoPendienteCtrl", ["alertService","$http", "$scope", "$window", "$q", "DocumentPersistedData", "ExternalDataService", "ModelService", "$state", "$stateParams", "$timeout", "$log", "NotificationService", "PrismUtilities", "prismSessionInfo", "$rootScope", "Toast",
function (alertService,$http, $scope, $window, $q, DocumentPersistedData, ExternalDataService, ModelService, $state, $stateParams, $timeout, $log, NotificationService, PrismUtilities, o, e, Toast) {

    var deferred = $q.defer();

    $scope.consultarDocPendientes = async function () {
        NotificationService.ajaxLoader("Validando Documentos pendientes", 'Espere unos segundos...');

        const url = window.location.href;
        const match = url.match(/docs\/(\d+)\/new/);

        var doc_sid = "";
        if (match) {
            doc_sid = match[1];
            console.log("SID:", doc_sid);
        } else {
            console.log("SID no encontrado");
        }

        var reqSettings = {
            url: "/api-arpis/Api.php?url=getSidPendiente",
            method: "POST",
            dataType: "json",
            contentType: 'application/json',
            params: {
                "sid": doc_sid
            },
            headers: {
                "accept": "application/json; charset=utf-8;"
            }
        };
                
        var respuesta = await $http(reqSettings);

        var arreglo_respuesta = respuesta.data;
        if(arreglo_respuesta.status){
            if(arreglo_respuesta.status == "ok" && arreglo_respuesta.msg == "ok"){ //No se encuentra ningún documento pendiente 
                $timeout(function() {
                    $(".modal").remove();
                    $(".modal-backdrop").remove();
                }, 200); 
            }else{
                console.log("error");
            }
        }else{ //Se encuentra documento pendiente

            var tienda_pendiente = false;

            respuesta.data.forEach((resp)=>{

                if(resp.TIPO == 'MISMO_WS'){
                    var sid_pendiente = resp.DOC_SID;
                    if(doc_sid == sid_pendiente){
                        $timeout(function() {
                            $(".modal").remove();
                            $(".modal-backdrop").remove();
                        }, 200); 
                    } else{
                        tienda_pendiente = true;
                        var modalOptions =  {
                            closeButtonText: 'Reanudar el documento pendiente',
                            headerText: 'Venta Pendiente',
                            bodyText1: 'Se encontro una venta no cerrada. ',
                            bodyText2: 'Por favor consultar los datos de la venta (items, precio venta, pago asociado, etc) para proceder con el cierre de la venta.'
                        };
                        alertService.showModal({}, modalOptions).then
                        (function (result) 
                            { 
                            
                                var baseUrl = window.location.origin + window.location.pathname;
                                var newHash = `#/register/pos/docs/${sid_pendiente}/new`;

                                // Redirecciona
                                window.location.href = baseUrl + newHash;
                                $timeout(function() {
                                    $(".modal").remove();
                                    $(".modal-backdrop").remove();
                                }, 200); 
                            }
                        );
                    }
                }else if (resp.WORKSTATION_NO){
                    Toast.Warning('Venta pendiente.', 'Se encontro una venta pendiente en la caja [' + resp.WORKSTATION_NO +']');
                }
            })

            if(!tienda_pendiente){
                $timeout(function() {
                    $(".modal").remove();
                    $(".modal-backdrop").remove();
                }, 200); 
            }
            
        }
        
    }

}])
 