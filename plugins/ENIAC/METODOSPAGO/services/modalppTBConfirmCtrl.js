window.angular.module('prismPluginsEniac.service.modalppTBConfirmCtrl', [])
    .service('modalppTBConfirmService', ['$uibModal', '$q',
        function ($uibModal, $q, $uibModalInstance) {

            var modalDefaults = {
                backdrop: true,
                keyboard: true,
                modalFade: true,
                templateUrl: '/customizations/template/Modal/ppTBConfirmModal.htm'
            };

            var modalOptions = {
                closeButtonText: 'Cancelar',
                actionButtonText: 'Continuar',
                headerText: 'Confirmación de tipo de procesamiento',
                DocType: [],
                errorValidacion: '',
                numOperReq:false
            };
            var Lst = {};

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
                        $scope.pptipoProcesamientoAn = 'ManualAn';
                        $scope.modalOptions.ok = function (ppTipoProcesamientoAn, ppNumeroOperacion) {
                            numOperReq=false;
                            if (ppTipoProcesamientoAn != undefined) {
                                if (ppNumeroOperacion != undefined)
                                    $uibModalInstance.close('Si;' + ppTipoProcesamientoAn + ";" + ppNumeroOperacion);
                                else
                                if (ppTipoProcesamientoAn == "IntegradoAn"){
                                    $scope.modalOptions.errorValidacion = "Debe indicar el número de operación para realizar la anulación.";
                                    numOperReq=true;
                                    document.getElementById('ppNumeroOperacion').focus();
                                }
                                else
                                    $uibModalInstance.close('Si;' + ppTipoProcesamientoAn);
                            } else
                                $scope.modalOptions.errorValidacion = "Debe indicar el Tipo de procesamiento para la anulación.";
                        };
                        $scope.modalOptions.close = function (result) {
                            $uibModalInstance.close('No');
                        };
                    };
                }
                return $uibModal.open(tempModalDefaults).result;
            };

        }
    ]);