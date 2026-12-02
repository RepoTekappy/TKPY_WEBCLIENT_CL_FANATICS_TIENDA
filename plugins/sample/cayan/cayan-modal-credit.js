/*
==============================================================================================================

Copyright © 2020 Retail Pro International, LLC. - All Rights Reserved.
This source code is Proprietary and Confidential Information of Retail Pro International, LLC.

==============================================================================================================
*/
'use strict';
angular
  .module('prismPluginsSample.component.cayanModalCredit', [])
  .component('cayanModalCredit', {
      templateUrl:'plugins/sample/cayan/cayan-modal-credit.htm',
      bindings:{
        href:'=',
        close:'<',
        dismiss:'<'
      },
      controllerAs:'$ctrl',
      controller:'cayanModalCreditCtrl'
    }
  )
  .controller('cayanModalCreditCtrl',[
      '$scope','cayanModalService','Toast','$uibModal','PrismUtilities','prismSessionInfo','NotificationService','DocumentPersistedData','ModelService','$translate','ExternalDataService','$http','LoadingScreen','$timeout','$q','PrintersService',
      function($scope,cayanModalService,Toast,$uibModal,PrismUtilities,prismSessionInfo,NotificationService,DocumentPersistedData,ModelService,$translate,ExternalDataService,$http,LoadingScreen,$timeout,$q,PrintersService) {
        var $ctrl = this;
        var theSession = prismSessionInfo.get();
        var prefs = theSession.preferences;
        var scope = ExternalDataService.scope;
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
            created_datetime: new Date().toISOString(), // now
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
          design: prefs.peripherals_output_deniedreceipts_print_design,
          printer: prefs.peripherals_output_deniedreceipts_print_printer,
          printOrder: '',
          email: DocumentPersistedData.BillToCustomerData.EmailAddress,
          whatToPrint: []
        };

        $ctrl.$onInit = function () {
          $ctrl.iframeSrc = $ctrl.href ? $ctrl.href : null;
        };
        $ctrl.iframeOnload = function () {
        };
        $ctrl.cancelCreditTransaction = function () {
          $ctrl.close({status: false, reason: 'canceled'});
        };

        // **** start of **** iframe URL change detection
        var lastDispatched = null;

        function iframeURLChange(iframe, callback) {
          var newHref;
          var dispatchChange = function () {
            try {
              newHref = (iframe && iframe.contentWindow && iframe.contentWindow.location && iframe.contentWindow.location.href) ? iframe.contentWindow.location.href : null;
            } catch (e) {
              angular.noop();
            }
            if (newHref !== lastDispatched) {
              callback(newHref);
              lastDispatched = newHref;
            }
          };
          var unloadHandler = function () {
            setTimeout(dispatchChange, 0);
          };

          function attachUnload() {
            try {
              iframe.contentWindow.removeEventListener('unload', unloadHandler);
              iframe.contentWindow.addEventListener('unload', unloadHandler);
            } catch (e) {
              angular.noop();
            }
          }

          if (iframe && iframe.contentWindow) {
            iframe.addEventListener('load', function () {
              attachUnload();
              dispatchChange();
            });
            attachUnload();
          }
        }

        iframeURLChange(document.getElementById('iframeCayanModal'), function (newURL) {
          var href = newURL ? newURL.toString().replace(/%2F/g, '/') : null;
          if (href && href.toLowerCase().indexOf('/eftmw/') >= 0) {
            $ctrl.launchModalSignature(href);
          }
        });
        // **** end of **** iframe URL change detection

        $ctrl.launchModalSignature = function(href) {
          var eftmwSid = href.toLowerCase().split('/eftmw/')[1].split('/')[0];
          var auth = href.toLowerCase().split('/give/')[1];
          cayanModalService.eftmw.sid = eftmwSid ? eftmwSid : null;
          cayanModalService.eftmw.auth = auth ? auth : null;

          var voidTransaction = function() {
            cayanModalService.Credit.Initiate({
              document_sid: cayanModalService.document.sid,
              actiontype: 'VOID_TRANSACTION',
              usegeniusdevice: false,
              forcedupcheck: false,
              token: $ctrl.eftmwData.token
            }).then(function (voidResult) {
              if (voidResult[0].approvalstatus.toLowerCase() !== 'approved') {
                Toast.Error(voidResult[0].approvalstatus, voidResult[0].errormessage);
                $ctrl.close({status: false, reason: 'cancel not approved'});
              } else {
                Toast.Error('4957', '6695');
                $ctrl.close({status: false, reason: 'canceled'});
              }
            }, function (error) {
              $ctrl.close({status: false, reason: 'error'});
            });
          };

          var showModalSignature = function (newTender) {
            var modalPromise = $uibModal.open({
              backdrop: 'static',
              size: 'lg',
              windowClass: 'modal',
              keyboard: false,
              templateUrl: 'plugins/sample/cayan/cayan-modal-signature.htm',
              controllerAs: '$ctrl',
              controller: function () {
                var $ctrl = this;
                $ctrl.close = modalPromise.close;
                $ctrl.dismiss = modalPromise.dismiss();
                $ctrl.user = {signature: ''};
                $ctrl.acceptSignature = function () {
                  var acceptedSigData = {
                    sigcapdata: JSON.stringify($ctrl.user.signature),
                    sid: cayanModalService.eftmw.sid
                  };
                  $ctrl.close({status: 'approved', acceptedSigData: acceptedSigData});
                };
                $ctrl.cancelSignature = function () {
                  NotificationService.addConfirm($translate.instant('1306') + ' ' + $translate.instant('1307'), '1305').then(function (allowed) {
                    if (allowed) {
                      $ctrl.close({status: 'canceled'});
                    }
                  });
                };
              }
            });
            if (modalPromise) {
              modalPromise.result.then(function (response) {
                if (response && response.status === 'approved') {
                  response.acceptedSigData.row_version = $ctrl.eftmwData.row_version;
                  cayanModalService.Credit.Update(response.acceptedSigData).then(function () {
                    cayanModalService.document.addTender(newTender).then(function () {
                      $ctrl.close({status: true, reason: 'approved_sig'});
                    }, function () {
                      $ctrl.close({status: false, reason: 'error'});
                    });
                  });
                } else {
                  if (response && response.status === 'canceled') {
                    voidTransaction();
                  } else {
                    $ctrl.close({status: false, reason: 'nosig'});
                  }
                }
              }, function (error) {
                $ctrl.close({status: false, reason: 'nosig'});
              });
            } else {
              $ctrl.close({status: false, reason: 'nosig'});
            }
          };

          var params = {
            sid: cayanModalService.eftmw.sid,
            cols: 'approvalstatus,errormessage,authcode,tendertype,token,row_version,amount,card_type_desc,card_type,cardnumber'
          };
          cayanModalService.Credit.Status(params).then(function (returnObject) {
            var returnValues = returnObject[0];
            $ctrl.eftmwData = returnValues;
            if (returnValues.approvalstatus.toLowerCase() === 'approved') {
              $ctrl.showSigCap = PrismUtilities.toBoolean(theSession.preferences.eft_mw_requires_sig_cap);
              if ($ctrl.showSigCap && parseFloat(theSession.preferences.eft_mw_sig_cap_floor_limit) > 0) {
                $ctrl.showSigCap = parseFloat(returnValues.amount) > parseFloat(theSession.preferences.eft_mw_sig_cap_floor_limit);
              }
              var newTender = ModelService.create('Tender');
              newTender.tender_type = returnValues.tendertype;
              newTender.document_sid = cayanModalService.document.sid;
              if (cayanModalService.tender.mode.toLowerCase() === 'take') {
                newTender.taken = returnValues.amount;
              } else {
                newTender.given = returnValues.amount;
              }
              newTender.authorization_code = returnValues.authcode;
              newTender.card_number = returnValues.cardnumber.substr(returnValues.cardnumber.length - 10);
              if (returnValues.card_type_desc.length > 0) {
                newTender.tender_name = returnValues.card_type_desc.substr(0, 25);
              } else {
                newTender.tender_name = newTender.printName(returnValues.tendertype).substr(0, 25);
              }
              newTender.eft_transaction_id = returnValues.token;
              newTender.eftdata1 = returnValues.card_type;
              if (!cayanModalService.isSigCapRequired || !$ctrl.showSigCap) {
                cayanModalService.document.addTender(newTender).then(function () {
                  $ctrl.close({status: true, reason: 'approved_nosig'});
                }, function () {
                  $ctrl.close({status: false, reason: 'error'});
                });
              } else {
                try {
                  showModalSignature(newTender);
                } catch (e) {
                  $ctrl.close({status: false, reason: 'error'});
                }
              }
            } else {
              if (!returnValues.errormessage) {
                returnValues.errormessage = returnValues.approvalstatus;
              }
              if (returnValues.approvalstatus.toLowerCase() === 'declined_duplicate') {
                NotificationService.addConfirm('2414', '2415').then(function (decision) {
                  DocumentPersistedData.DocumentInformation.DuplicateTransaction = decision;
                  $ctrl.close({
                    status: decision ? true : false,
                    reason: 'declined_duplicate',
                    eftmwData: $ctrl.eftmwData
                  });
                }, function () {
                  $ctrl.close({status: false, reason: 'declined_duplicate'});
                });
              } else if (returnValues.approvalstatus.toLowerCase() === 'user_cancelled') {
                Toast.Error('4957', '6695');
                $ctrl.close({status: false, reason: 'canceled'});
              } else {
                Toast.Error('1185', returnValues.errormessage);
                $ctrl.close({status: false, reason: 'unknown'});
              }
            }
          }, function (error) {
            $ctrl.close({status: false, reason: 'unknown'});
          });
        };

        ////////////////////////////////////////////////////////
        /* callback from iOS shell when Cayan app completes  */
        window.geniusMiniCallback = function (data) {
          LoadingScreen.Enable = true;
          LoadingScreen.topMsg = $translate.instant('7841');
          scope.$apply(function () {
            var mData = JSON.parse(data.Result);
            var payload = [
              {
                MethodName: 'LogEvent',
                Params: {
                  LogLevel: 3,
                  LogType: 0,
                  Message: 'geniusMiniCallback: ' + data.Result //print the stringified
                }
              }
            ];
            $http.post('v1/rpc', payload);
            if (mData.ValidationKey) {
              //need to pull from eftmv table to update status and check for transport details as needed
              $http.get('/v1/rest/eftmw?filter=(validationkey,eq,' + mData.ValidationKey + ')&cols=*')
                .then(function (response) {
                  if (response && response.data && response.data.length) {
                    var eftmvRecord = response.data[0];
                    eftmvRecord.approvalstatus = mData.Status;
                    cayanModalService.SetGeniusMiniStatus(eftmvRecord);
                    handleGeniusMiniStatus(mData, eftmvRecord);
                  } else {
                    handleGeniusMiniStatus(mData);
                  }
                }, function (err) {
                  handleGeniusMiniStatus(mData);
                });
            } else {
              handleGeniusMiniStatus(mData);
            }
          });
        };

        function geniusDetailsByTransportKeyLoop(eftmvRecord,msg,record,index,defObj) {
          if (!defObj) {
            defObj = $q.defer();
          }
          index = index ? index : 0;
          msg = msg !== 'Timeout waiting for host.' ? msg : 'Timeout waiting for host.';
          if (index < 30) {
            index++;
            var validConfig = eftmvRecord && eftmvRecord.transportkey &&
              prefs.eft_mw_merchant_name.length > 0 &&
              prefs.eft_mw_merchant_site_id.length > 0 &&
              prefs.eft_mw_merchant_key.length > 0;
            if (validConfig) {
              $http.post('/api/backoffice?action=DetailsByTransportKey', {
                data: [{ TransportKey: eftmvRecord.transportkey }]
              }).then(function(response) {
                  if ('data' in response && response.data.data && response.data.data.length > 0) {
                    var record = response.data.data[0].detailsbytransportkeyresult;
                    var payload = [
                      {
                        MethodName: 'LogEvent',
                        Params: {
                          LogLevel: 3,
                          LogType: 0,
                          Message: 'TransportKey-'+eftmvRecord.transportkey+', DetailsByTransportKey: (' + index +')' +JSON.stringify(record)
                        }
                      }
                    ];
                    $http.post('v1/rpc', payload);
                    if (record.status.toLowerCase() !== 'approved') {
                      $timeout(function() {
                        geniusDetailsByTransportKeyLoop(eftmvRecord,msg,record,index,defObj);
                      }, 2000);
                    } else {
                      defObj.resolve(record);
                    }
                  } else {
                    $timeout(function() {
                      geniusDetailsByTransportKeyLoop(eftmvRecord,msg,record,index,defObj);
                    }, 2000);
                  }
                },
                function(err) {
                  defObj.resolve('error');
                  Toast.Error('6694','ApiV2.6',0,true);
                }
              );
            } else {
              Toast.Error('6694','Invalid payment configuration.', 0,true);
              defObj.resolve('error');
            }
          } else {
            Toast.Error('6694', 'Transaction failed, and details not available.',0,true);
            defObj.resolve('error');
          }

          return defObj.promise;
        }

        /** function to handle the printing of declined receipts based on preferences in the admin console **/
        function printDeclinedReceipt(EMVData) {
          DocumentPersistedData.PrintDesignData.PrintType = 'creditinfo';
          DocumentPersistedData.PrintDesignData.Title = 'Declined Receipt';
          DocumentPersistedData.PrintDesignData.Design = prefs.peripherals_output_deniedreceipts_print_design;
          DocumentPersistedData.PrintDesignData.Printer = prefs.peripherals_output_documents_print_printer;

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
              amount:
              DocumentPersistedData.DocumentInformation.Tenders.CurrentAmt,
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

        function handleGeniusMiniStatus(mData, eftmvRecord) {
          switch (mData.Status) {
            case 'UserCancelled': {
              LoadingScreen.Enable = false;
              Toast.Error('4957', '6695');
              $ctrl.close({status: false, reason: 'canceled'});
              break;
            }
            case 'DECLINED_DUPLICATE': {
              LoadingScreen.Enable = false;
              Toast.Error('6694','6696');
              $ctrl.close({status: false, reason: 'declined_duplicate'});
              break;
            }
            case 'DECLINED': {
              LoadingScreen.Enable = false;
              Toast.Error('6694', mData.ErrorMessage, 0, true);
              var EMVData = {};
              EMVData.card_type = mData.PaymentType ? mData.PaymentType : '';
              EMVData.cardnumber = mData.AccountNumber ? mData.AccountNumber : '';
              if (mData.AdditionalParameters && mData.AdditionalParameters.hasOwnProperty('EMV')) {
                //Stores the returned EMV Pin Statement
                EMVData.emv_pinstatement = mData.AdditionalParameters.EMV.PINStatement;
                if (mData.AdditionalParameters.EMV.hasOwnProperty( 'ApplicationCryptogram')) {
                  //Stores the returned EMV Crypto Cryptogram Type
                  EMVData.emv_crypto_cryptogramtype = mData.AdditionalParameters.EMV.ApplicationCryptogram.CryptogramType;
                  //Stores the returned EMV Crypto Cryptogram
                  EMVData.emv_crypto_cryptogram = mData.AdditionalParameters.EMV.ApplicationCryptogram.Cryptogram;
                }
                if (mData.AdditionalParameters.EMV.hasOwnProperty('ApplicationInformation')) {
                  //Stores the returned EMV AI AID
                  EMVData.emv_ai_aid = mData.AdditionalParameters.EMV.ApplicationInformation.Aid;
                  //Stores the returned EMV AI APP LABEL
                  EMVData.emv_ai_applabel = mData.AdditionalParameters.EMV.ApplicationInformation.ApplicationLabel;
                  //Stores the returned EMV Card Exp Date
                  EMVData.emv_ci_cardexpirydate = mData.AdditionalParameters.EMV.ApplicationInformation.ApplicationExpiryDate;
                }
              }
              if (EMVData.emv_ai_aid || EMVData.emv_ai_applabel || EMVData.emv_ci_cardexpirydate || EMVData.emv_crypto_cryptogramtype ||
                EMVData.emv_crypto_cryptogram || EMVData.emv_pinstatement) {
                printDeclinedReceipt(EMVData);
              }
              $ctrl.close({status: false, reason: 'declined'});
              break;
            }
            case 'REFERRAL': {
              LoadingScreen.Enable = false;
              Toast.Error('6694', '6697');
              $ctrl.close({status: false, reason: 'error'});
              break;
            }
            case 'FAILED': {
              var msg = (mData.ErrorMessage && mData.ErrorMessage.length)?mData.ErrorMessage:'Timeout waiting for host.';
              geniusDetailsByTransportKeyLoop(eftmvRecord, msg).then(function(record) {
                if (record !== 'error') {
                  if (record.status === 'APPROVED') {
                    if (eftmvRecord) {
                      eftmvRecord.approvalstatus = 'APPROVED';
                      eftmvRecord.row_version = eftmvRecord.row_version + 1; //second update
                      cayanModalService.SetGeniusMiniStatus(eftmvRecord);
                    }
                    if (record.paymentdetails && record.paymentdetails.length) {
                      var newTender = ModelService.create('Tender');
                      newTender.tender_type = mData.PaymentType === 'GIFT' ? 10 : 2;
                      newTender.document_sid = document.sid;
                      newTender.authorization_code = record.paymentdetails[0].authorizationcode;
                      if (record.paymentdetails[0].transactiontype === 'SALE' || record.paymentdetails[0].transactiontype === 'FORCE') {
                        newTender.taken = record.totalamountapproved;
                      } else if (record.paymentdetails[0].transactiontype === 'REFUND') {
                        newTender.given = record.totalamountapproved;
                      }
                      newTender.card_number = record.paymentdetails[0].accountnumber;
                      newTender.tender_name = record.paymentdetails[0].paymenttype;
                      newTender.eft_transaction_id = record.paymentdetails[0].token;
                      newTender.eftdata1 = record.paymentdetails[0].paymenttype;
                      cayanModalService.document.addTender(newTender).then(function () {
                        LoadingScreen.Enable = false;
                        $ctrl.close({status: true, reason: 'approved_sig'});
                      }, function () {
                        LoadingScreen.Enable = false;
                        $ctrl.close({status: false, reason: 'error'});
                      });
                    }
                  } else {
                    LoadingScreen.Enable = false;
                    $ctrl.close({status: false, reason: 'error'});
                  }
                } else {
                  LoadingScreen.Enable = false;
                  $ctrl.close({status: false, reason: 'error'});
                }
              }, function() {
                $ctrl.close({status: false, reason: 'error'});
              });
              break;
            }
            case 'APPROVED': {
              var newTender = ModelService.create('Tender');
              newTender.tender_type = mData.PaymentType === 'GIFT' ? 10 : 2;
              newTender.document_sid = document.sid;
              newTender.authorization_code = mData.AuthorizationCode;
              if (mData.TransactionType === 'SALE' || mData.TransactionType === 'FORCE') {
                newTender.taken = mData.AmountApproved;
              } else if (mData.TransactionType === 'REFUND') {
                newTender.given = mData.AmountApproved;
              }
              newTender.card_number = mData.AccountNumber;
              newTender.tender_name = mData.PaymentType;
              newTender.eft_transaction_id = mData.Token;
              newTender.eftdata1 = mData.PaymentType;
              if (mData.AdditionalParameters && mData.AdditionalParameters.hasOwnProperty('EMV')) {
                newTender.emv_pinstatement = mData.AdditionalParameters.EMV.PINStatement;
                if (mData.AdditionalParameters.EMV.hasOwnProperty('ApplicationCryptogram')) {
                  newTender.emv_crypto_cryptogramtype = mData.AdditionalParameters.EMV.ApplicationCryptogram.CryptogramType;
                  newTender.emv_crypto_cryptogram = mData.AdditionalParameters.EMV.ApplicationCryptogram.Cryptogram;
                }
                if (mData.AdditionalParameters.EMV.hasOwnProperty('ApplicationInformation')) {
                  newTender.emv_ai_aid = mData.AdditionalParameters.EMV.ApplicationInformation.Aid;
                  newTender.emv_ai_applabel = mData.AdditionalParameters.EMV.ApplicationInformation.ApplicationLabel;
                  newTender.emv_ci_cardexpirydate = mData.AdditionalParameters.EMV.ApplicationInformation.ApplicationExpiryDate;
                }
              }

              cayanModalService.document.addTender(newTender).then(function () {
                LoadingScreen.Enable = false;
                $ctrl.close({status: true, reason: 'approved'});
              }, function () {
                LoadingScreen.Enable = false;
                $ctrl.close({status: false, reason: 'error'});
              });
              break;
            }
          }
        }
      }
    ]
  )
;
