/*
==============================================================================================================

Copyright © 2020 Retail Pro International, LLC. - All Rights Reserved.
This source code is Proprietary and Confidential Information of Retail Pro International, LLC.

==============================================================================================================
*/
'use strict';
angular
  .module('prismPluginsSample.service.cayanModalService', [])
  .factory('cayanModalService', [
      '$rootScope','$resource', '$q', '$http', 'PrismUtilities', 'prismSessionInfo', 'Toast', 'NotificationService', '$uibModal', 'ExternalDataService', 'ModelService', 'CreditCardTypes', '$state', 'DocumentPersistedData', 'ShopperDisplay', 'TenderTypes','Transaction','$timeout','PrintersService','$stateParams',
      function($rootScope,$resource, $q, $http, PrismUtilities, prismSessionInfo, Toast, NotificationService, $uibModal, ExternalDataService, ModelService, CreditCardTypes, $state, DocumentPersistedData, ShopperDisplay, TenderTypes,Transaction,$timeout,PrintersService,$stateParams) {

        var sessionInfo = prismSessionInfo.get();

        var api = {
          eftmwAPI: '/v1/rest/eftmw/:sid',
          mwCEDAPI: '/v1/rest/ced/:sid',
          document : [],
          tender : [],
          sequence : null,
          cayanData : [],
          eftmw:{
            sid: null,
            auth: null,
            href:null
          },
          isSigCapRequired: true,
          validConfig : sessionInfo.preferences.eft_mw_merchant_name.length > 0 &&
            sessionInfo.preferences.eft_mw_merchant_site_id.length > 0 &&
            sessionInfo.preferences.eft_mw_merchant_key.length > 0,
        };
        var mwResource = $resource(api.eftmwAPI, {}, PrismUtilities.resourceMethods);
        var CEDResource = $resource(api.mwCEDAPI, {}, PrismUtilities.resourceMethods);
        var creditAction = '';
        var authcode = '';
        var printData = {
          store_name: '',
          store_number: '',
          store_code: '',
          store_address_line1: '',
          store_address_line2: '',
          store_address_line3: '',
          store_address_line4: '',
          store_address_line5: '',
          store_address_zip: '',
          store_phone: '',
          created_datetime: new Date().toISOString(),
          card_type: '',
          card_number: '',
          amount: '',
          emv_appinfo_aid: '',
          emv_appinfo_applicationlabel: '',
          emv_cardinfo_cardexpirydate: '',
          emv_crypto_cryptogram: '',
          emv_crypto_cryptogramtype: '',
          emv_pinstatement: '',
          cashier_login_name: '',
          employee1_login_name: ''
        };
        var printSpec = {
          quantity: '1',
          design: sessionInfo.preferences.peripherals_output_deniedreceipts_print_design,
          printer: sessionInfo.preferences.peripherals_output_deniedreceipts_print_printer,
          printOrder: '',
          email: DocumentPersistedData.BillToCustomerData.EmailAddress,
          whatToPrint: []
        };

        function generateRegisterID() {
          var storeNumber = sessionInfo.storenumber.toString();
          var workstationNumber = sessionInfo.workstationid.toString();
          if (storeNumber.length > 4) {
            storeNumber = storeNumber.substr(storeNumber.length - 4);
          } else if (storeNumber < 4) {
            while (storeNumber.length < 4) {
              storeNumber = '0' + storeNumber;
            }
          }
          if (workstationNumber.length > 4) {
            workstationNumber = workstationNumber.substr(workstationNumber.length - 4);
          } else if (workstationNumber < 4) {
            while (workstationNumber.length < 4) {
              workstationNumber = '0' + workstationNumber;
            }
          }
          return storeNumber + workstationNumber;
        }

        api.Credit = {
          Initiate: function (params) {
            var defObj = $q.defer();
            var CreditInitiateResource;
            var initData = [{origin_application: sessionInfo.application}];
            if (params.document_sid && params.actiontype !== undefined && params.usegeniusdevice !== undefined && params.forcedupcheck !== undefined) {
              initData[0] = angular.extend(initData[0], params);
              initData[0].register_id = generateRegisterID();
              if (sessionInfo.preferences.eft_mw_terminal_id) {
                initData[0].terminal_id = sessionInfo.preferences.eft_mw_terminal_id;
              } else {
                initData[0].terminal_id = generateRegisterID();
              }
              mwResource = $resource(api.eftmwAPI, {}, PrismUtilities.resourceMethods);
              CreditInitiateResource = mwResource.create(initData);
              CreditInitiateResource.$promise.then(function (data) {
                defObj.resolve(PrismUtilities.responseParser(data));
              }, function (error) {
                defObj.reject(error);
              });
            } else {
              console.error('Invalid or Missing Properties - document_sid, actiontype, usegeniusdevice, and forcedupcheck are required for MerchantWare transactions');
              defObj.reject();
            }
            return defObj.promise;
          },

          Status: function (params) {
            var defObj = $q.defer();
            var CreditStatusResource;
            if (params.sid) {
              mwResource = $resource(api.eftmwAPI, {sid: params.sid}, PrismUtilities.resourceMethods);
              CreditStatusResource = mwResource.query(params);
              CreditStatusResource.$promise.then(function (data) {
                defObj.resolve(PrismUtilities.responseParser(data));
              }, function (data) {
                defObj.reject(data);
              });
            } else {
              console.error('Invalid or Missing Properties - sid is required for MerchantWare transactions.');
              defObj.reject();
            }

            return defObj.promise;
          },

          Update: function (params) {
            var defObj = $q.defer();
            var CreditUpdateResource;
            if (params.sid && params.row_version !== undefined) {
              mwResource = $resource(api.eftmwAPI, {sid: params.sid, filter: 'row_version,eq,' + params.row_version}, PrismUtilities.resourceMethods);
              CreditUpdateResource = mwResource.update([params]);
              CreditUpdateResource.$promise.then(function (data) {
                defObj.resolve(PrismUtilities.responseParser(data));
              }, function (data) {
                defObj.reject(data);
              });
            } else {
              console.error('Invalid or Missing Properties - sid and row_version are required for MerchantWare transactions.');
              defObj.reject();
            }
            return defObj.promise;
          },

          RemoteDevice: function (params) {
            var defObj = $q.defer();
            var CreditDeviceResource;
            if (params.transportkey !== undefined && params.sid && params.document_sid !== undefined) {
              CEDResource = $resource(api.mwCEDAPI, {sid: params.sid}, PrismUtilities.resourceMethods);
              CreditDeviceResource = CEDResource.create([{transportkey: params.transportkey, sid: params.document_sid}]);
              CreditDeviceResource.$promise.then(function () {
                defObj.resolve();
              }, function (data) {
                defObj.reject(data);
              });
            } else {
              console.error('Invalid or Missing Properties - sid, transportkey, and document_sid are required for MerchantWare transactions.');
              defObj.reject();
            }
            return defObj.promise;
          }
        };

        api.checkUseGeniusDevicePref = function() {
          var deferred = $q.defer();
          if (PrismUtilities.toBoolean(sessionInfo.preferences.eft_mw_use_genius_device)) {
            deferred.resolve(true);
          } else {
            NotificationService.addConfirm('2404', '2405').then(function(response) {
              deferred.resolve(response);
            });
          }
          return deferred.promise;
        };

        api.ListDevices = function() {
          var defObj = $q.defer();
          var DeviceResource;
          CEDResource = $resource(api.mwCEDAPI, {}, PrismUtilities.resourceMethods);
          DeviceResource = CEDResource.query();
          DeviceResource.$promise.then(function(data) {
            defObj.resolve(PrismUtilities.responseParser(data));
          }, function(data) {
            defObj.reject(data);
          });
          return defObj.promise;
        };

        api.SetGeniusMiniStatus = function(params) {
          var defObj = $q.defer();
          var getResource, setResource;
          mwResource = $resource(api.eftmwAPI, {sid: params.sid, filter: 'row_version,eq,' + params.row_version}, PrismUtilities.resourceMethods);
          setResource = mwResource.update([params]);
          setResource.$promise.then(function(response) {
            defObj.resolve(PrismUtilities.responseParser(response));
          }, function(data) {
            defObj.reject(data);
          });
          return defObj.promise;
        };

        api.cancelRemoteDevice = function(deviceID, deviceTransactionSid) {
          var defObj = $q.defer();
          var CreditDeviceResource;
          if (!deviceID) {
            console.error('EFT Service - Cancel Remote Device - deviceID must not be empty!');
            defObj.reject();
          } else {
            CEDResource = $resource(api.mwCEDAPI + '/cancel', { sid: deviceID }, PrismUtilities.resourceMethods);
            CreditDeviceResource = CEDResource.update({eftmwsid: deviceTransactionSid});
            CreditDeviceResource.$promise.then(function() {
              defObj.resolve();
            }, function(data) {
              defObj.reject(data);
            });
          }
          return defObj.promise;
        };

        api.keyedEntry = function(deviceID, deviceTransactionSid) {
          var defObj = $q.defer();
          var CreditDeviceResource;
          if (!deviceID) {
            console.error('EFT Service - Customer Keyed Entry - deviceID must not be empty!');
            defObj.reject();
          } else {
            CEDResource = $resource(api.mwCEDAPI + '/keyedsale', { sid: deviceID }, PrismUtilities.resourceMethods);
            CreditDeviceResource = CEDResource.update({ eftmwsid: deviceTransactionSid });
            CreditDeviceResource.$promise.then(function() {
              defObj.resolve();
            }, function(data) {
              defObj.reject(data);
            });
          }
          return defObj.promise;
        };

        function showError(error) {
          if (error && error.data && error.data[0] && error.data[0].exterrormsg) {
            Toast.Error('1185', error.data[0].exterrormsg);
          } else if (error && error.data && error.data[0] && error.data[0].errormsg) {
            Toast.Error('1185', error.data[0].errormsg);
          } else {
            Toast.Error('1185', 'ApiV2.6');
          }
        }

        function getTenderRule(tenderPref, index) {
          var cut = tenderPref.split(',');
          if (index === 'oTender') {
            if (cut[1]) {
              return cut[1];
            } else {
              return 0;
            }
          } else if (index === 'rMutiple') {
            if (cut[2]) {
              return cut[2];
            } else {
              return 0;
            }
          }
          var bools = cut[0].split('');
          return bools[index] === 'T';
        }

        function getCreditIParam(dupCheck, entrymode, usegeniusdevice, href) {
          if (PrismUtilities.toBoolean(api.tender.forceCreditAuth)) {
            creditAction = 'CREDIT_FORCE';
            authcode = api.tender.creditAuth;
          }
          var iParams = {
            document_sid: api.document.sid,
            eft_invc_no: api.sequence,
            actiontype: creditAction,
            amount: api.tender.amount,
            usegeniusdevice: usegeniusdevice?true:false,
            forcedupcheck: dupCheck,
            authcode: authcode
          };
          if (entrymode) {
            iParams.entrymode = entrymode;
          }
          if (href) {
            iParams.web_redirect = href;
          }
          return(iParams);
        }

        api.initGeniusMini = function(overrideDupeChecking) {
          var defObj = $q.defer();
          var dupCheck = overrideDupeChecking || DocumentPersistedData.DocumentInformation.DuplicateTransaction;
          DocumentPersistedData.DocumentInformation.DuplicateTransaction = false;

          var miniModal = $uibModal.open({
            backdrop: 'static',
            keyboard: false,
            templateUrl: '/plugins/sample/cayan/EFT-Cayan-Mini-Device.htm',
            controller: ['$scope',
              function($scope) {
                $scope.close = miniModal.close;
                $scope.dismiss = miniModal.dismiss;

                $scope.giveTender = api.tender.mode.toLowerCase() === 'give';
                $scope.swipe = function() {
                  var iParams = getCreditIParam(dupCheck, 'SWIPED', true);
                  api.Credit.Initiate(iParams).then(function(creditInit) {
                    if (creditInit && creditInit[0]) {
                      api.cayanData = creditInit[0];
                      var href = 'Genius://v2/pos/?request={"Transportkey":"' + creditInit[0].transportkey + '","Format":"JSON","CallbackURL":"rpprism://geniusMini"}';
                      api.isSigCapRequired = false;
                      api.runCreditModal(href).then(function(response){
                        $scope.close(response);
                      }, function(dismiss){
                        $scope.close(dismiss);
                      });
                    } else {
                      Toast.Error('1185', '5086');
                      $scope.dismiss();
                    }
                  }, function(error) {
                    showError(error);
                    $scope.dismiss();
                  });
                };
                $scope.keyed = function() {
                  var iParams = getCreditIParam(dupCheck, 'KEYED', true);
                  api.Credit.Initiate(iParams).then(function(creditInit) {
                    if (creditInit && creditInit[0]) {
                      api.cayanData = creditInit[0];
                      var href = 'Genius://v2/pos/?request={"Transportkey":"' + creditInit[0].transportkey + '","Format":"JSON","CallbackURL":"rpprism://geniusMini"}';
                      api.isSigCapRequired = false;
                      api.runCreditModal(href).then(function(response){
                        $scope.close(response);
                      }, function(dismiss){
                        $scope.close(dismiss);
                      });
                    } else {
                      Toast.Error('1185', '5086');
                      $scope.dismiss();
                    }
                  }, function(error) {
                    showError(error);
                    $scope.dismiss();
                  });
                };
                $scope.bypass = function() {
                  $scope.close('bypass');
                };
                $scope.cancel = function() {
                  $scope.dismiss();
                };
              }
            ]
          });

          miniModal.result.then(function(str, transportkey) {
            if (str === 'bypass') {
              api.makeCreditTransaction(false).then(function(data){
                defObj.resolve(data);
              }, function(){
                defObj.resolve({status:false, reason:'error'});
              });
            } else {
              defObj.resolve({status:true, reason:null});
            }
          }, function() {
            defObj.resolve({status:false, reason:'error'});
          });
          return defObj.promise;
        };

        api.geniusDevicePrompt = function(overrideDupeChecking) {
          var defObj = $q.defer();
          var dupCheck = overrideDupeChecking || DocumentPersistedData.DocumentInformation.DuplicateTransaction;
          function duplicateTransactionPrompt() {
            NotificationService.addConfirm('2414', '2415').then(function(decision){
              if (decision) {
                api.geniusDevicePrompt(true);
              } else {
                defObj.resolve({status:false, reason:'declined_duplicate'});
              }
            });
          }

          function printDeclinedReceipt(EMVData) {
            DocumentPersistedData.PrintDesignData.PrintType = 'creditinfo';
            DocumentPersistedData.PrintDesignData.Title = 'Declined Receipt';
            DocumentPersistedData.PrintDesignData.Design = sessionInfo.preferences.peripherals_output_deniedreceipts_print_design;
            DocumentPersistedData.PrintDesignData.Printer = sessionInfo.preferences.peripherals_output_documents_print_printer;
            ModelService.get('Store', {
              sid: prismSessionInfo.get().storesid,
              cols: 'address1,address2,address3,address4,address5,phone1,store_name,store_code,store_number,zip'
            }).then(function(data) {
              printData = {
                store_name: data[0].store_name,
                store_number: data[0].store_number,
                store_code: data[0].store_code,
                store_address_line1: data[0].address1,
                store_address_line2: data[0].address2,
                store_address_line3: data[0].address3,
                store_address_line4: data[0].address4,
                store_address_line5: data[0].address5,
                store_address_zip: data[0].zip,
                store_phone: data[0].phone1,
                card_type: EMVData.card_type,
                card_number: EMVData.cardnumber,
                amount: DocumentPersistedData.DocumentInformation.Tenders.CurrentAmt,
                emv_appinfo_aid: EMVData.emv_ai_aid,
                emv_appinfo_applicationlabel: EMVData.emv_ai_applabel,
                emv_cardinfo_cardexpirydate: EMVData.emv_ci_cardexpirydate,
                emv_crypto_cryptogram: EMVData.emv_crypto_cryptogram,
                emv_crypto_cryptogramtype: EMVData.emv_crypto_cryptogramtype,
                emv_pinstatement: EMVData.emv_pinstatement
              };
            }).then(function() {
              var docParams = {
                sid: DocumentPersistedData.DocumentInformation.Sid,
                cols: 'document_number,cashier_login_name,employee1_login_name'
              };
              ModelService.get('Document', docParams).then(function(data) {
                printData.cashier_login_name = data[0].cashier_login_name;
                printData.employee1_login_name = data[0].employee1_login_name;
                DocumentPersistedData.PrintDesignData.Payload = printData;
                printSpec.whatToPrint.push(DocumentPersistedData.PrintDesignData.Payload);
              }).then(function() {
                PrintersService.printAction(null,'EFT Information',printSpec.whatToPrint);
              });
            });
          }

          DocumentPersistedData.DocumentInformation.DuplicateTransaction = false;
          var iParams = getCreditIParam(dupCheck, null, true);
          api.Credit.Initiate(iParams).then(function(creditInit) {
            creditInit[0].debit = parseInt(api.tender.type) === 11;
            var modalPromise = $uibModal.open(
              {
                backdrop: 'static',
                keyboard: false,
                templateUrl: '/plugins/sample/cayan/EFT-Cayan-Device.htm',
                controller: 'cayanDeviceController',
                resolve: {
                  MWData: function() {
                    return angular.copy(creditInit[0]);
                  }
                }
              }, function(error) {
                showError(error);
                return false;
              });
            modalPromise.result.then(function(returnObject) {
              if (returnObject.addtender) {
                var newTender = ModelService.create('Tender');
                newTender.tender_type = returnObject.mwdata.tendertype;
                newTender.document_sid = api.document.sid;
                api.document.due_amt -= api.tender.amount;
                newTender.authorization_code = returnObject.mwdata.authcode;
                newTender.card_number = returnObject.mwdata.cardnumber;
                if (api.tender.mode.toLowerCase() === 'take') {
                  newTender.taken = returnObject.mwdata.amount;
                } else {
                  newTender.given = returnObject.mwdata.amount;
                }
                if (returnObject.mwdata.card_type_desc.length > 0) {
                  newTender.tender_name = returnObject.mwdata.card_type_desc.substr(0,25);
                } else {
                  newTender.tender_name = newTender.printName();
                }
                newTender.eft_transaction_id = returnObject.mwdata.token;
                newTender.eftdata1 = returnObject.mwdata.card_type;
                newTender.emv_ai_aid = returnObject.mwdata.emv_ai_aid;
                newTender.emv_ai_applabel = returnObject.mwdata.emv_ai_applabel;
                newTender.emv_ci_cardexpirydate = returnObject.mwdata.emv_ci_cardexpirydate;
                newTender.emv_crypto_cryptogramtype = returnObject.mwdata.emv_crypto_cryptogramtype;
                newTender.emv_crypto_cryptogram = returnObject.mwdata.emv_crypto_cryptogram;
                newTender.emv_pinstatement = returnObject.mwdata.emv_pinstatement;
                if (returnObject.mwdata.errormessage === 'APPROVED_No_Signature') {
                  Toast.Success('2413', '2412');
                }
                api.doAddTender(newTender, returnObject.mwdata).then(function(response){
                  defObj.resolve(response);
                });
              } else {
                if (returnObject.runWithoutDevice) {
                  if (parseInt(api.tender.type) === 2) {
                    api.makeCreditTransaction(dupCheck).then(function(response){
                      defObj.resolve(response);
                    });
                  } else {
                    defObj.resolve({status:false, reason:'wrong transaction'});
                  }
                } else {
                  if (returnObject.mwdata.approvalstatus === 'DECLINED_DUPLICATE') {
                    $timeout(function() {
                      duplicateTransactionPrompt();
                    }, 500);
                  } else {
                    if (returnObject) {
                      var EMVDataExists =
                        returnObject.mwdata.emv_ai_aid ||
                        returnObject.mwdata.emv_ai_applabel ||
                        returnObject.mwdata.emv_ci_cardexpirydate ||
                        returnObject.mwdata.emv_crypto_cryptogramtype ||
                        returnObject.mwdata.emv_crypto_cryptogram ||
                        returnObject.mwdata.emv_pinstatement;
                      if (returnObject.mwdata.amount < api.tender.amount && returnObject.mwdata.card_type === 'GIFT') {
                        if (!returnObject.mwdata.errormessage && returnObject.mwdata.amount < api.tender.amount) {
                          NotificationService.addAlert('3231', returnObject.mwdata.approvalstatus).then(function() {
                            if (EMVDataExists) {
                              printDeclinedReceipt(returnObject.mwdata);
                            }
                          });
                        } else if (!returnObject.mwdata.errormessage && (returnObject.mwdata.approvalstatus === 'DECLINED' ||returnObject.mwdata.approvalstatus ==='DECLINED;MP')) {
                          NotificationService.addAlert('4299',returnObject.mwdata.approvalstatus).then(function() {
                            if (EMVDataExists) {
                              printDeclinedReceipt(returnObject.mwdata);
                            }
                          });
                        } else {
                          NotificationService.addAlert(returnObject.mwdata.errormessage, returnObject.mwdata.approvalstatus).then(function() {
                            if (EMVDataExists) {
                              printDeclinedReceipt(returnObject.mwdata);
                            }
                          });
                        }
                      } else {
                        NotificationService.addAlert(returnObject.mwdata.errormessage,returnObject.mwdata.approvalstatus).then(function() {
                          if (EMVDataExists) {
                            printDeclinedReceipt(returnObject.mwdata);
                          }
                        });
                      }
                    }
                    defObj.resolve({status:false, reason:'error'});
                  }
                }
              }
            }, function(error) {
              defObj.resolve({status:false, reason:'canceled'});
            });
          }, function(error) {
            showError(error);
            defObj.resolve();
          });
          return defObj.promise;
        };

        api.makeCreditTransaction = function(overrideDupeChecking) {
          var defObj = $q.defer();
          var errorCond;
          var iParams = getCreditIParam(overrideDupeChecking, null, false, location.href + '/eftmw/' + api.tender.mode);
          api.Credit.Initiate(iParams).then(function(creditInit) {
            if (creditInit && creditInit[0]) {
              api.cayanData = creditInit[0];
              api.Credit.Update(
                {
                  web_redirect: location.href + '/eftmw/' + api.cayanData.sid + '/' + api.tender.mode + '/' + sessionStorage.getItem('PRISMAUTH'),
                  row_version: api.cayanData.row_version,
                  sid: api.cayanData.sid
                }
              ).then(function(creditUpdate) {
                ShopperDisplay.Redraw();
                var href = sessionInfo.preferences.eft_mw_web_transaction_server + api.cayanData.transportkey ;
                api.isSigCapRequired = true;
                api.runCreditModal(href).then(function(response){
                  defObj.resolve(response);
                }, function(dismiss){
                  defObj.resolve(dismiss);
                });
              }, function(error) {
                showError(error);
                defObj.resolve({status:false, reason:'error'});
              });
            }
          }, function(error) {
            showError(error);
            defObj.resolve({status:false, reason:'error'});
          });

          return defObj.promise;
        };

        api.runCreditModal = function(href) {
          var defObj = $q.defer();
          api.eftmw.href = href;
          var modalPromise = $uibModal.open({
            backdrop:'static',
            size:'lg',
            windowClass: 'modal',
            keyboard:false,
            template: '<cayan-modal-credit href="$ctrl.href" close="$ctrl.close" dismiss="$ctrl.dismiss"></cayan-modal-credit>',
            controllerAs: '$ctrl',
            controller: function($scope) {
              var $ctrl = this;
              $ctrl.href = href;
              $ctrl.close = modalPromise.close;
              $ctrl.dismiss = modalPromise.dismiss;
            },
          });
          modalPromise.result.then(function(response){
            defObj.resolve(response);
          }, function(){
            defObj.resolve({status:false, reason:'canceled'});
          });
          return defObj.promise;
        };

        api.doAddTender = function(newTender, mwData) {
          var defObj = $q.defer();
          if (api.document) {
            api.document.addTender(newTender).then(function() {
              var docParams = {
                sid: api.document.sid,
                cols: '*'
              };
              ModelService.get('Document', docParams).then(function(data) {
                api.document = data[0];
                if (api.document.due_amt === 0 && PrismUtilities.toBoolean(sessionInfo.preferences.automatically_print_update_balanced_document)) {
                  defObj.resolve({status:true, reason:'print'});
                } else {
                  defObj.resolve({status:true});
                }
              }, function(){
                defObj.resolve({status:false, reason:'error'});
              });
            }, function() {
              defObj.resolve({status:false, reason:'error'});
            });
          } else {
            defObj.resolve({status:false, reason:'error'});
          }
          return defObj.promise;
        };

        api.initCreditTransaction = function(doctenderParams) {
          var defObj = $q.defer();

          var close = function(params) {
            if (params) {
              defObj.resolve(params);
            } else {
              defObj.resolve({status:false});
            }
          };

          var proceedNext = function() {
              var docParams = {
                sid: api.document.sid,
                cols: '*'
              };
              ModelService.get('Document', docParams).then(function(data) {
                api.document = data[0];
                api.sequence = api.document.eft_invoice_number;
                var tName = TenderTypes.getPrefName(api.tender.type);
                if (tName) {
                  var oTender = getTenderRule(sessionInfo.preferences['pos_tenders_rules_' + tName], 'oTender') * 1;
                  var rMutiple = getTenderRule(sessionInfo.preferences['pos_tenders_rules_' + tName], 'rMutiple') * 1;
                  if (api.tender.mode.toLowerCase() === 'take') {
                    var checkVal = api.tender.amount - api.document.due_amt - rMutiple;
                    var multiplicator = Math.pow(10, 2);
                    var newVal = parseFloat((checkVal * multiplicator).toFixed(11));
                    checkVal = (Math.round(newVal) / multiplicator).toFixed(2);
                    if (checkVal > oTender) {
                      Toast.Error('1185', '3276');
                      close({status:false, reason:'error', errmsg:'3276'});
                    }
                  }
                }
                Transaction.Tender.roundTender(api.tender, api.document.transaction_total_amt).then(function(resp) {
                  api.tender.amount = resp.amount;
                  switch (api.tender.type) {
                    case 2:
                      if (api.validConfig) {
                        if (PrismUtilities.toBoolean(sessionInfo.preferences.eft_mw_use_genius_device)) {
                          if (PrismUtilities.toBoolean(sessionInfo.preferences.eft_mw_use_genius_mini_device)) {
                            api.initGeniusMini(false).then(function(response){
                              close(response);
                            }, function(){
                              close({status:false, reason:'error'});
                            });
                          } else {
                            api.geniusDevicePrompt(false).then(function(response){
                              close(response);
                            }, function(){
                              close({status:false, reason:'error'});
                            });
                          }
                        } else {
                          api.makeCreditTransaction(false).then(function(response){
                            close(response);
                          }, function(){
                            close({status:false, reason:'error'});
                          });
                        }
                      } else {
                        Toast.Error('6501', '6502');
                        close({status:false, reason:'invalid config', errmsg:'6502'});
                      }
                      break;
                    default:
                      close({status:false, reason: 'wrong transaction'});
                      break;
                  }
                }, function() {
                  close({status:false, reason:'error'});
                });
              }, function() {
                close({status:false, reason:'error'});
              });
          };

          if (doctenderParams) {
            api.document = doctenderParams.document?doctenderParams.document:null;
            api.tender = doctenderParams.tender?doctenderParams.tender:null;
          }
          if (api.document && api.tender && api.tender.type === 2 && sessionInfo.preferences.eft_provider === '1') {
            creditAction = 'CREDIT_' + api.tender.mode.toUpperCase();
            if (parseFloat(api.tender.amount) === 0) {
              NotificationService.addAlert('2400', '2401').then(function () {
                close({status:false, reason:'no_amount', errmsg:'2400'});
              });
            } else {
              proceedNext();
            }
          } else {
            close({status:true, reason:'wrong transaction'});
          }

          return defObj.promise;
        };

        api.makeGiftTransaction = function(useCedFlag) {
          var defObj = $q.defer();
          var modalPromise = $uibModal.open({
            backdrop: 'static',
            keyboard: false,
            templateUrl: '/plugins/sample/cayan/EFT-Cayan-Gift.htm',
            controller: 'cayanGiftCardController',
            resolve: {
              CayanData: function() {
                return {
                  useCED: useCedFlag,
                  actionType: (api.tender.mode.toLowerCase() === 'take') ? 'GIFT_TAKE' : 'GIFT_GIVE',
                  titleId: (api.tender.mode.toLowerCase() === 'take') ? '1481' : '1482',
                  forTender: true
                };
              }
            }
          });
          modalPromise.result.then(function(response){
            defObj.resolve(response);
          }, function(){
            defObj.resolve({status:false, reason:'canceled'});
          });
          return defObj.promise;
        };


        api.addGiftCardPurchaseTenderToDocument = function(giftCardTenderPayload) {
          var defObj = $q.defer();
          if (giftCardTenderPayload.addtender) {
            ExternalDataService.scope.tender.amount = giftCardTenderPayload.mwdata.amount;
            api.tender.amount = giftCardTenderPayload.mwdata.amount;
            var newTender = ModelService.create('Tender');
            newTender.tender_type = 10;
            newTender.document_sid = api.document.sid;
            if (giftCardTenderPayload.mode === 'take') {
              newTender.taken = giftCardTenderPayload.mwdata.amount;
            } else {
              newTender.given = giftCardTenderPayload.mwdata.amount;
            }
            newTender.balance = giftCardTenderPayload.mwdata.balance;
            newTender.authorization_code = giftCardTenderPayload.mwdata.authcode;
            newTender.card_number = giftCardTenderPayload.mwdata.cardnumber;
            var mwCardTypes = CreditCardTypes.getMWCardTypes();
            newTender.tender_name = mwCardTypes[giftCardTenderPayload.mwdata.paymenttype].name;
            newTender.eft_transaction_id = giftCardTenderPayload.mwdata.token;
            newTender.eftdata1 = CreditCardTypes.getMWCardTypes()[parseInt(giftCardTenderPayload.mwdata.paymenttype)].sid;
            api.document.addTender(newTender).then(function() {
              ModelService.get('Document', {
                sid: api.document.sid,
                cols: 'sid,transaction_total_amt,due_amt'
              }).then(function(data) {
                api.document = data[0];
                defObj.resolve({status:true});
              });
            }, function(error) {
              showError(error);
              defObj.resolve({status:false});
            });
          } else {
            if (giftCardTenderPayload && giftCardTenderPayload.mwdata.actiontype !== 'GIFT_BALANCE') {
              if (!giftCardTenderPayload.mwdata.errormessage && giftCardTenderPayload.mwdata.amount < ExternalDataService.scope.tender.amount) {
                NotificationService.addAlert('3231',giftCardTenderPayload.mwdata.approvalstatus);
              } else if (!giftCardTenderPayload.mwdata.errormessage && giftCardTenderPayload.mwdata.approvalstatus === 'DECLINED') {
                NotificationService.addAlert('4299',giftCardTenderPayload.mwdata.approvalstatus);
              } else {
                Toast.Error(giftCardTenderPayload.mwdata.approvalstatus, giftCardTenderPayload.mwdata.errormessage);
              }
            }
            defObj.resolve({status:false});
          }
          return defObj.promise;
        };

        api.initGiftTransaction = function(doctenderParams) {
          var defObj = $q.defer();

          var close = function(params) {
            if (params) {
              defObj.resolve(params);
            } else {
              defObj.resolve({status:false});
            }
          };

          var proceedNext = function() {
            if (api.validConfig) {
              api.checkUseGeniusDevicePref().then(function(response1) {
                api.makeGiftTransaction(response1).then(function(response2){
                  if (response2) {
                    api.addGiftCardPurchaseTenderToDocument(response2).then(function(response3){
                      close(response3);
                    });
                  } else {
                    close({status:false});
                  }
                }, function () {
                  close({status:false});
                });
              });
            } else {
              Toast.Error('6501', '6502');
              close({status:false, reason:'invalid config', errmsg:'6502'});
            }
          };

          if (doctenderParams) {
            api.document = doctenderParams.document?doctenderParams.document:null;
            api.tender = doctenderParams.tender?doctenderParams.tender:null;
          }
          if (api.document && api.tender && api.tender.type === 10 && sessionInfo.preferences.eft_provider === '1') {
              proceedNext();
          } else {
            close({status:true, reason:'wrong transaction'});
          }

          return defObj.promise;
        };

        return api;
      }
    ]
  );
