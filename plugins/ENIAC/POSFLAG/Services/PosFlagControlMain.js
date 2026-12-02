//* V.1.
var PosFlagControlMain = ['$q','$state','PosFlagControlPrismService','NotificationService',
function ($q,$state,PosFlagControlPrismService,NotificationService) {


//***************
//LIMPIAR VALORES
//***************
function limpiarSesion(){
	sessionStorage.setItem('PFCONTROL_POSFLAG_LIST', JSON.stringify([]));
	sessionStorage.setItem('PFCONTROL_POSFGLAG1', '-1');
	sessionStorage.setItem('PFCONTROL_CONFIGURATION', JSON.stringify([]));
	sessionStorage.setItem('BOLETAMANUALNO', "");
	sessionStorage.setItem('PFCONTROL_FISCALDOCUMENTNUMBER', "");
};


return {
	

	//*****************
	//ANTES DE INSERTAR
	//*****************
	beforerInsertDocument: function(){
		var d = $q.defer();
		limpiarSesion();
		d.resolve();
		return d.promise;	
	},
	
	//**********************
	//BUSCA LISTA DE POSFLAG
	//**********************
	getPosFlagOptions: function(){
		return PosFlagControlPrismService.getPosFlagOptions();
	},
	
	//**********************
	//VALIDA SI PUEDE INSERTAR EL ITEM
	//**********************
	CheckIfDocHaveMaxItem: function(sid,proceso){
		return PosFlagControlPrismService.CheckIfDocHaveMaxItem(sid,proceso);
	},
	
	//**********************
	//VALIDA EL TOTAL DEL DOCUMENTO Y  EL TIPO
	//**********************
	ReturnDocInfo: function(sid){
		return PosFlagControlPrismService.ReturnDocInfo(sid);
	},
	
	//***************************
	//ACTUALIZA VALOR DE POSFLAG1
	//***************************
	updatePosFlag: function(sid,posId,posValue){
		
		console.log('posValue '+posValue.flag_option);

		return PosFlagControlPrismService.updatePosFlag(sid,posId,posValue);
	},


	//*****************************************************
	//VERIFICA SI EL DOCUMENTO TIENE UN POSFLAG1 YA SETEADO Y SETEA LA SESION CON SU VALOR
	//*****************************************************
	checkPosFlag: function(sid){
		var d = $q.defer();
		limpiarSesion();
		PosFlagControlPrismService.getDocumentBySid(sid).then(function(thisDocument){
			/*
			if(thisDocument.receipt_type==1){
				sessionStorage.setItem('PFCONTROL_POSFGLAG1', '61 Nota Crédito Elec');	
				
			}else
			if(thisDocument.pos_flag1!=undefined){
				if (thisDocument.pos_flag1!='61 Nota Crédito Elec')
					sessionStorage.setItem('PFCONTROL_POSFGLAG1', thisDocument.pos_flag1);	
				else
					sessionStorage.setItem('PFCONTROL_POSFGLAG1', '39 Boleta Electrónic');	
			};
			*/
			if(thisDocument.pos_flag1!=undefined){
				sessionStorage.setItem('PFCONTROL_POSFGLAG1', thisDocument.pos_flag1);	
			};
			if (thisDocument.fiscal_document_number!=undefined){
				sessionStorage.setItem('PFCONTROL_FISCALDOCUMENTNUMBER', thisDocument.fiscal_document_number);	
			};
			
			d.resolve();
		});
		
		return d.promise;
	},

	
	//
	//MARCA EN LA LISTA COMO SELECCIONADO EL VALOR QUE TIENE LA SESSION 
	//
	GetSelectedPosFlag1: function(){
		var posSelected = sessionStorage.getItem('PFCONTROL_POSFGLAG1');
		if(typeof posSelected != 'string'){
			posSelected='';
		} 
		return posSelected;
	},
	
	/////////////////////////////////////////////////////////////////////////////////////////////
	//Obtiene Fiscal_Document_Number
	/////////////////////////////////////////////////////////////////////////////////////////////
	GetFiscalDocNumber: function(){
		var FiscalDocNumber = sessionStorage.getItem('PFCONTROL_FISCALDOCUMENTNUMBER');
		
		return FiscalDocNumber;
	},

	/////////////////////////////////////////////////////////////////////////////////////////////
	//Obtiene Info 1
	/////////////////////////////////////////////////////////////////////////////////////////////
	getCustomerInfo1: function(cus_sid){

		//if ( (cust_sid!=undefined) && (cust_sid!=''))
		//{
			var Info1 =PosFlagControlPrismService.getCustBySid(cus_sid);
			Info1.then(function (result) {
				return result;
			});
		//}
		//else
		//	return '';
		
		
	},
	//*****************************************************
	//VERIFICA 	SI RECEIPT_TYPE=1 Pone PosFLag= NOta Credito
	//			SI RECEIPT_TYPE=0 Pone PosFlag=Boleta Elec
	//*****************************************************
	checkReceipt_Type: function(sid){
		var d = $q.defer();
		//limpiarSesion();
		PosFlagControlPrismService.getDocumentBySid(sid).then(function(thisDocument){
			var posFlagvalue=thisDocument.pos_flag1;
			var currentPosFlag = sessionStorage.getItem('PFCONTROL_POSFGLAG1');
			
			if ((posFlagvalue==undefined) || (posFlagvalue==''))
				posFlagvalue="  ";
			if ((thisDocument.receipt_type==1) && (posFlagvalue.substring(0, 2)!='61')){
				//ACTUALIZO EL POSFLAG
				PosFlagControlPrismService.updatePosFlag(sid,1,'61 NOTA CRED ELECT');
			}
			else if ((thisDocument.receipt_type==0) && (posFlagvalue.substring(0, 2)=='61')){
				//ACTUALIZO EL POSFLAG
				PosFlagControlPrismService.updatePosFlag(sid,1,'39 BOLETA ELECT');
			}
			else
			{
				if ((thisDocument.transaction_total_amt<0) && (posFlagvalue.substring(0, 2)!='61'))
				{
					//ACTUALIZO EL POSFLAG
					PosFlagControlPrismService.updatePosFlag(sid,1,'61 NOTA CRED ELECT');
				}
				if(thisDocument.pos_flag1!=undefined){
					sessionStorage.setItem('PFCONTROL_POSFGLAG1', thisDocument.pos_flag1);	
				};
			}

			d.resolve();
		});
		
		return d.promise;
	},
	
	
	
};

}];


var app = window.angular.module('prismPluginsEniac.service.PosFlagControlMain', [])
.service('PosFlagControlMain', PosFlagControlMain);
