window.angular.module('prismPluginsEniac.service.ModalDepositCtrl',[])
.service('modalDepositService', ['$uibModal','$q','$sce',
// NB: For Angular-bootstrap 0.14.0 or later, use $uibModal above instead of $modal
function ($uibModal,$q,$sce,$uibModalInstance) {

    var modalDefaults = {
        backdrop: true,
        keyboard: true,
        modalFade: true,
        templateUrl: '/customizations/template/Modal/DepositModal.htm'
    };
	
    var modalOptions = {
        closeButtonText: 'Cancelar',
        actionButtonText: 'Guardar',
        headerText: 'Cargar Depósito',
        bodyText1: '',
        Cuenta:'',
        MontoCierre:'0',
		errorValidacion:''
    };
	
	//$scope.LstPostFlag1 = [ {ID: '000001', Title: 'Chicago'}, {ID: '000002', Title: 'New York'}, {ID: '000003', Title: 'Washington'}, ]; 
	

    this.showModal = function (customModalDefaults, customModalOptions) {
        if (!customModalDefaults) customModalDefaults = {};
        customModalDefaults.backdrop = 'static';
        return this.show(customModalDefaults, customModalOptions);
    };
    this.show = function (customModalDefaults, customModalOptions) {
        //Create temp objects to work with since we're in a singleton service
        var tempModalDefaults = {};
        var tempModalOptions = {};
		
		

        //Map angular-ui modal custom defaults to modal defaults defined in service
        angular.extend(tempModalDefaults, modalDefaults, customModalDefaults);

        //Map modal.html $scope custom properties to defaults defined in service
        angular.extend(tempModalOptions, modalOptions, customModalOptions);

        if (!tempModalDefaults.controller) {
            tempModalDefaults.controller = function ($scope, $uibModalInstance) {
                $scope.modalOptions = tempModalOptions;
                $scope.Cuenta=$scope.modalOptions.Cuenta;
                $scope.Monto=$scope.modalOptions.MontoCierre;
                $scope.modalOptions.ok = function (DepositoNro,BankName,Cuenta,Sucursal,Monto,Observacion) {
					var blnContinuar=true;
                    $scope.modalOptions.errorValidacion="";
                    if ((DepositoNro==undefined))
                    {
                        $scope.modalOptions.errorValidacion=$scope.modalOptions.errorValidacion +"</br>El Nro de Depósito" + ", ";
                        blnContinuar=false;
                    }
                    if ((BankName==undefined))
                    {
                        $scope.modalOptions.errorValidacion=$scope.modalOptions.errorValidacion + "</br>El Banco, ";
                        blnContinuar=false;
                    }
                    if ((Cuenta==undefined))
                    {
                        $scope.modalOptions.errorValidacion=$scope.modalOptions.errorValidacion + "</br>La cuenta, ";
                        blnContinuar=false;
                    }  
                    if ((Monto==undefined) || (Monto==""))
                    {
                        $scope.modalOptions.errorValidacion=$scope.modalOptions.errorValidacion + "</br>El Monto, ";
                        blnContinuar=false;
                    }    
                    if ((Sucursal==undefined))
                    {
                        $scope.modalOptions.errorValidacion=$scope.modalOptions.errorValidacion + "</br>La sucursal, ";
                        blnContinuar=false;
                    }  


                    if ((blnContinuar==true))
					{
                    //$uibModalInstance.close('result');
					//var folioOrig = document.getElementById("FolioFactOrg").value;
                        if (Observacion==undefined)
                            Observacion=""; 
						$uibModalInstance.close('Si;' + DepositoNro + ';'+BankName + ';'+Cuenta+ ';'+Sucursal+';'+Monto+';'+Observacion);
					}
					else
                    {
                        $scope.modalOptions.errorValidacion="Los siguientes campos son requeridos: " + $scope.modalOptions.errorValidacion.substring(0,$scope.modalOptions.errorValidacion.length-2);
                        $scope.formattedMessage = $sce.trustAsHtml($scope.modalOptions.errorValidacion);
                       
                    }
						 
                };
                $scope.modalOptions.close = function (result) {
                    //$uibModalInstance.dismiss('cancel');
                    $uibModalInstance.close('No');
                };
            };
        }
		
		

        return $uibModal.open(tempModalDefaults).result;
    };
    
	

}]);