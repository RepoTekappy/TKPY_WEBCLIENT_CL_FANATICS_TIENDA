window.angular.module('prismPluginsSample.service.AlertCtrl',[])
.service('alertService', ['$uibModal',
// NB: For Angular-bootstrap 0.14.0 or later, use $uibModal above instead of $modal
function ($uibModal,$uibModalInstance) {

    var modalDefaults = {
        backdrop: true,
        keyboard: true,
        modalFade: true,
        templateUrl: '/customizations/template/Modal/AlertModal.htm'
    };

    var modalOptions = {
        closeButtonText: 'Close',

        headerText: 'Proceed?',
        bodyText1: 'Perform this action?',
		bodyText2: 'Perform this action?'
    };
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
                
                $scope.modalOptions.close = function (result) {
                    //$uibModalInstance.dismiss('cancel');
                    $uibModalInstance.close('No');
                };
            };
        }

        return $uibModal.open(tempModalDefaults).result;
    };
    

}]);