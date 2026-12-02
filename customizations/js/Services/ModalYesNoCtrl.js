window.angular.module('prismPluginsSample.service.ModalYesNoCtrl',[])
.service('modalService', ['$uibModal','$sce',
// NB: For Angular-bootstrap 0.14.0 or later, use $uibModal above instead of $modal
function ($uibModal,$sce,$uibModalInstance) {

    var modalDefaults = {
        backdrop: true,
        keyboard: true,
        modalFade: true,
        templateUrl: '/customizations/template/Modal/YesNoModal.htm'
    };

    var modalOptions = {
        closeButtonText: 'Close',
        actionButtonText: 'OK',
        headerText: 'Proceed?',
        bodyText: 'Perform this action?'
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
				$scope.formattedMessage = $sce.trustAsHtml($scope.modalOptions.bodyText);
                $scope.modalOptions.ok = function (result) {
                    //$uibModalInstance.close('result');
                    $uibModalInstance.close('Si');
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