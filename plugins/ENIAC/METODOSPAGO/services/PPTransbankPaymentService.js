window.angular
    .module('prismPluginsEniac.service.ppTransbankPaymentService', [])
    .factory('ppTransbankPaymentService', [
        '$q',
        '$http',
        '$filter',
        '$state',
        'PrismUtilities',
        '$translate',
        'prismSessionInfo',
        'ModelService',
        'DocumentPersistedData',
        '$uibModal',
        'Transaction',
        'ExternalDataService',
        'Toast',
        'NotificationService',
        function (
            $q,
            $http,
            $filter,
            $state,
            PrismUtilities,
            $translate,
            prismSessionInfo,
            ModelService,
            DocumentPersistedData,
            $uibModal,
            Transaction,
            ExternalDataService,
            Toast,
            NotificationService

        ) {
            'use strict';

            var scope = ExternalDataService.scope;
            var prefs = prismSessionInfo.get().preferences;

            var addTender = function (payment, amount) {
                var deferred = $q.defer(),
                    newTender = ModelService.create('Tender');
                newTender.given = parseFloat(amount);
                newTender.tender_type = ((payment.datatarjeta.split('~')[1] == 0) ? 2 : 11);
                if (newTender.tender_type == 2) {
                    switch (payment.datatarjeta.split('~')[3]) {
                        case 'VI':
                            newTender.tender_name = 'Visa';
                            break;
                        case 'AX':
                            newTender.tender_name = 'AmEx';
                            break;
                        case 'DC':
                            newTender.tender_name = 'Diners';
                            break;
                        default:
                            newTender.tender_name = payment.datatarjeta.split('~')[3];
                            break;
                    }
                    newTender.creditType = payment.datatarjeta.split('~')[3];
                    newTender.card_type_name = payment.datatarjeta.split('~')[2];
                } else {
                    newTender.tender_name = "Debit";
                }
                newTender.prevent_void = false;
                newTender.document_sid = Transaction.Document.active.sid;               
                newTender.authorization_code = payment.authorization_code;
                newTender.eftdata0 = payment.datatarjeta;

                finalizeTender(newTender).then(function () {
                    deferred.resolve();
                });
                return deferred.promise;
            };

            var finalizeTender = function (newTender) {
                var deferred = $q.defer();
                Transaction.Document.active.addTender(newTender).then(
                    function (crt) {
                        deferred.resolve({
                            method: 'success'
                        }); 
                    },
                    function (error) {
                        deferred.resolve({
                            method: 'cancel'
                        }); 
                    }
                );
                return deferred.promise;
            };

            var API = {                
                Initialize: function (DocSid,  TenderSIdSelected) {
                    var deferred = $q.defer();
                    API.GetRefundTenders(DocSid).then(function (data) {
                        if (data.length > 0) {
                            var index = data.findIndex(x => x.tender_sid == TenderSIdSelected);
                            API.voidTransaction('give',  data[index].amount, data[index].eftdata0, data[index].tender_type, '').then(function () {

                                deferred.resolve();
                            });
                        } else {
                            Toast.Warning('2920', 'Operación no permitida.');
                        }
                    });

                    return deferred.promise;
                },                
                voidTransaction: function (typeProcess, amount, eftdata0, tender_type,  numeroOperacion) {
                    var deferred = $q.defer(),
                        payload = {
                            "eftdata0": eftdata0,
                            "strTransactionSID": DocumentPersistedData.DocumentInformation.Sid,
                            "tender_type": tender_type,
                            "operationNumber": numeroOperacion
                        };

                    NotificationService.ajaxLoader($translate.instant('TDC'), $translate.instant('P-TR'));
                    $http.post('/v1/rest/calltransbankrefund', payload).then(function (data) {
                        try {
                            var payment = angular.fromJson(data.data);
                            $(".modal").remove();
                            $(".modal-backdrop").remove();

                            if (!payment.code && !payment.ErrorCode && payment.OverallResult !== 'Failure' && data.status !== 501) {
                                if (payment.invc_sid == DocumentPersistedData.DocumentInformation.Sid) {
                                    if (payment.authorization_code != "") {
                                        if (typeProcess == 'give') {
                                            console.log(new Date().getHours() + ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - servicio que reversa el pago ejecutado exitosamente");
                                            API.AddTenderToDocument(payment, amount).then(
                                                function (response) {
                                                    // Reload page to show added tenders
                                                    ExternalDataService.scope.init();
                                                    deferred.resolve(response);
                                                },
                                                function (error) {
                                                    deferred.resolve(error);
                                                }
                                            );
                                        } else {
                                            if (typeProcess == 'refund') {
                                                console.log(new Date().getHours() + ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - servicio que reversa el pago ejecutado exitosamente");
                                                deferred.resolve();
                                            } else {

                                                Toast.Error('1185', 'Operacion invalida', null, true);
                                                deferred.reject();
                                            }
                                        }
                                    } else {
                                        Toast.Error('1185', 'No se pudo confirmar el reverso' + payment.strMessage, null, true);
                                        deferred.reject();
                                    }
                                }
                            } else {
                                console.log(payment.errormsg);
                                if (payment.code || data.strMessage) { 
                                    Toast.Error('1185',  payment.strMessage, null, true);
                                } else {
                                    Toast.Error('1185', '5283', null, true);
                                }
                                deferred.reject();
                            }
                        } catch (err) {
                            $(".modal").remove();
                            $(".modal-backdrop").remove();
                            Toast.Error('1185', 'Un error ha ocurrido en el proceso de reverso del pago: ' + err.message, null, true);
                            deferred.reject();
                        }
                    }, function (error) {
                        $(".modal").remove();
                        $(".modal-backdrop").remove();
                        deferred.reject();
                    });
                    return deferred.promise;
                },
                GetRefundTenders: function (DocSid) {
                    var deferred = $q.defer();

                    var payload = [{
                        Params: {
                            DocSid: DocSid
                        },
                        MethodName: 'CCTender'
                    }];
                    $http.post('/v1/rpc', payload).then(
                        function (response) {
                            if (response.status === 200) {
                                var ccData = PrismUtilities.responseParser(
                                    response.data[0].params.tenderlist
                                );
                                deferred.resolve(ccData);
                            } else {
                                deferred.resolve();
                            }
                        },
                        function (error) {
                            deferred.resolve(error);
                        }
                    );

                    return deferred.promise;
                },
                AddTenderToDocument: function (payment, amount) {
                    var deferred = $q.defer();
                    addTender(payment, amount).then(
                        function () {
                            deferred.resolve();
                        },
                        function (error) {
                            deferred.resolve(error);
                        }
                    );
                    return deferred.promise;
                }
            };
            return API;
        }
    ]);