//* V.1.
//**************************************
//CONTROL PARA POSFLAG

//**************************************

var SlipControlCtrl = [
  "$scope",
  "$q",
  "SlipControlMain",
  "$window",
  "$stateParams",
  "DocumentPersistedData",
  "ModelService",
  "$state",
  "ShopperDisplay",
  function (
    $scope,
    $q,
    SlipControlMain,
    $window,
    $stateParams,
    DocumentPersistedData,
    ModelService,
    $state,
    ShopperDisplay
  ) {
    "use strict";

   
	//**********************************
    //SETEA LA CANTIDAD MAXIMA DE LINEAS
    //**********************************
	$scope.loadMaxLines = function (){
		var NROLINEASBOLETA = 1;
		var NROLINEASOTROSDOC =1;
		ModelService.get('Customization', { 
                           filter:'name,eq,EniacProxy_SAMCL',
                           cols:'configuration' 
                       }).then(function(config){
                           if (config.length>0)
                           {
                               var FEGeneralConfig = config[0].configuration;
							   var custom = angular.fromJson(FEGeneralConfig);
							   NROLINEASBOLETA = custom.NROLINEASBOLETA;
							   NROLINEASOTROSDOC = custom.NROLINEASOTROSDOC;
							   sessionStorage.setItem("PFCONTROL_MAXLINEOT",NROLINEASOTROSDOC);
						   }
						});
		
		
	};
	

    //**********************************
    //EJECUTA CUANDO ENTRA AL DOCUMENTO
    //**********************************
    //$scope.posFlagControl.FiscalDocId= PosFlagControlMain.GetFiscalDocNumber;
    console.log(DocumentPersistedData.DocumentInformation);
	$scope.loadMaxLines();
    
  },
];

//*******************************
//LAYOUTCTRL - REGISTRO DE MODULO
//*******************************

var app = window.angular
  .module("prismPluginsEniac.controller.SlipControlCtrl", [])
  .controller("SlipControlCtrl", SlipControlCtrl);
