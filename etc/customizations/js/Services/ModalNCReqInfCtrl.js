window.angular.module('prismPluginsSample.service.ModalNCReqInfCtrl',[])
.service('modalNCReqInfService', ['$uibModal','$q',
// NB: For Angular-bootstrap 0.14.0 or later, use $uibModal above instead of $modal
function ($uibModal,$q,$uibModalInstance) {

    var modalDefaults = {
        backdrop: true,
        keyboard: true,
        modalFade: true,
        templateUrl: '/customizations/template/Modal/NCReqInfoModal.htm'
    };
	var d = new Date();
	var currentMonth=d.getMonth()+1;
	if (currentMonth.length=1)
		currentMonth = '0'+currentMonth;
    var modalOptions = {
        closeButtonText: 'Cancelar',
        actionButtonText: 'Continuar',
        headerText: 'Solicitud de Información',
        bodyText1: 'Perform this action?',
		DocType: [],
		Date: d.getFullYear() + '-' + currentMonth + '-' + d.getDate(),
		errorValidacion:''
    };
	var Lst={};
	//$scope.LstPostFlag1 = [ {ID: '000001', Title: 'Chicago'}, {ID: '000002', Title: 'New York'}, {ID: '000003', Title: 'Washington'}, ]; 
	
	var fechaOrig=d.getFullYear() + '-' + d.getMonth() + '-' + d.getDay();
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
                $scope.modalOptions.ok = function (FolioFactOrg,TipoDocOrig,fechaOrig) {
					if ((FolioFactOrg!=undefined) && (TipoDocOrig!=undefined) && (fechaOrig!=undefined))
					{
                    //$uibModalInstance.close('result');
					//var folioOrig = document.getElementById("FolioFactOrg").value;
						$uibModalInstance.close('Si;' + FolioFactOrg + ';' +  TipoDocOrig + ';' + fechaOrig);
					}
					else
						 $scope.modalOptions.errorValidacion="Todos los datos son requeridos";
                };
                $scope.modalOptions.close = function (result) {
                    //$uibModalInstance.dismiss('cancel');
                    $uibModalInstance.close('No');
                };
            };
        }
		
		

        return $uibModal.open(tempModalDefaults).result;
    };
    
	 this.loadPostFlag1=function(){
		var d = $q.defer();
		
		
			
			var listPosFlag = JSON.parse(sessionStorage.getItem('CHILE_POSFLAG_LIST'));
			console.log(listPosFlag.length);
			if((listPosFlag.length==0)){
				LayoutChilePpal.getPosFlagOptions().then(function(data){
					if(data.data.length>0){
						d.resolve(data.data);
					}else{
						d.reject();
					}
				}).catch(function(data){
					d.reject();
				});	
				

			}else{
				if(listPosFlag.length>0){
					d.resolve(listPosFlag);
				}else{
					d.reject();
				}
			}
		
		return d.promise;
		
	};

}]);