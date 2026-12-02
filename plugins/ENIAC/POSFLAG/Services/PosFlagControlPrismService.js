//* V.1.
var PosFlagControlPrismService = ['$q', '$http', '$cookieStore', 'ModelService', 'prismSessionInfo','NotificationService','ResourceNotificationService','$state','$uibModal','DocumentPersistedData',
function ($q, $http, $cookieStore, ModelService, prismSessionInfo,NotificationService,ResourceNotificationService,$state,$uibModal,DocumentPersistedData) {

//*****************************************************
//BUSCAR EL INFO 1 DE CUSTOMER
//*****************************************************
function getCustomerBySid(cust_sid){
	var d = $q.defer();
	ModelService.get('Customer',{sid:cust_sid,cols:'info1,sid,row_version'}).then(function(data){
		var thisDocument= data[0];
		d.resolve(thisDocument.info1);
	});
	return d.promise;
};

//*****************************************************
//BUSCAR LOS VALORES QUE SE NECESITAN PARA EL DOCUMENTO
//*****************************************************
function recargarDocumento(sid){
	var d = $q.defer();
	//var documentSid = DocumentPersistedData.DocumentInformation.Sid;
	ModelService.get('Document',{sid:sid,cols:'pos_flag1,receipt_type,sid,row_version'}).then(function(data){
		var thisDocument= data[0];
		d.resolve(thisDocument);
	});
	return d.promise;
};
	

//**************************************************************
//BUSCA TODOS LOS VALORES PARA ELDOCUMENTO ENVIADO POR PARAMETRO
//**************************************************************
function recargarDocumentoSid(documentSid){
	var d = $q.defer();
	if(documentSid.length>0){
		ModelService.get('Document',{sid:documentSid,cols:'*'}).then(function(data){
			var thisDocument= data[0];
			d.resolve(thisDocument);
		});
	}else{
		d.reject();
	}
	
	return d.promise;
};

return {
	//*****************
	//BUSCA DOC POR SID
	//*****************
	getDocumentBySid: function(sid){
		return recargarDocumentoSid(sid);
	},
	
	//*****************
	//ACTUALIZA POSFLAG 
	//*****************
	updatePosFlag: function(sid,posId,posValue){
		var d 	 = $q.defer();
		console.log('entró a actualizar');
		console.log(posId);
		console.log(posValue);

		setTimeout(function(){
			recargarDocumento(sid).then(function(thisDocument){
			if(posId==1){
				{
					if (posValue.flag_option!=undefined)
						thisDocument.pos_flag1=posValue.flag_option;
					else
					{
						thisDocument.pos_flag1=posValue;
						//thisDocument.row_version=thisDocument.row_version;
					}
				}
				
			}
			if (thisDocument.pos_flag1.substring(0, 2)=='61')
				thisDocument.receipt_type=1;
			else if ((thisDocument.pos_flag1.substring(0, 2)=='33') || (thisDocument.pos_flag1.substring(0, 2)=='39'))
				thisDocument.receipt_type=0;
			
			console.log(thisDocument.pos_flag1);
			sessionStorage.setItem('PFCONTROL_POSFGLAG1', thisDocument.pos_flag1);
			
			
			thisDocument.save().then(function(){
					console.log('refrescando version');
					$state.go($state.current, {}, {reload: true});
					d.resolve();
				
				
			}).catch(function(err){
				console.log(err);
				d.reject();
			});
			
			return d.promise;
		});
		},1000);
		
		 
	},

	updateFiscalDocID:function(fiscal_doc_id_no)
	{
		var x=fiscal_doc_id_no;
		recargarDocumento();
		
	},
	
	//***********************************************
	//BUSCA LA CANTIDAD DE ITEMS EN EL DOC Y VALIDA SI ALCANZO EL MAXIMO
	//***********************************************
	CheckIfDocHaveMaxItem: function(sid,proceso){
		var d 	= $q.defer();
		
		
		ModelService.get('Document',{sid:sid,cols:'*'}).then(function(data){
			var thisDocument= data[0];
			var TotalItems= thisDocument.items.length;
			if (proceso=='I')
				TotalItems= TotalItems +1;
			var MaxLineBol = sessionStorage.getItem("PFCONTROL_MAXLINEBOL");
			var MaxLineOtr = sessionStorage.getItem("PFCONTROL_MAXLINEOT");
			if (thisDocument.pos_flag1.substring(0,2)=='39')
			{
				if (TotalItems<=MaxLineBol)
					d.resolve(false);
				else
					d.resolve(true);
			}
			else
			{
				if (TotalItems<=MaxLineOtr)
					d.resolve(false);
				else
					d.resolve(true);
			}
				
		});
		
		
		return d.promise;
	},
	
	ReturnDocInfo:function(sid){
		var d 	= $q.defer();
		
		
		ModelService.get('Document',{sid:sid,cols:'sid,receipt_type,transaction_total_amt,pos_flag1'}).then(function(data){
			var thisDocument= data[0];
			
			d.resolve(thisDocument);
			
		});
		
		
		return d.promise;
	},
	
	//***********************************************
	//BUSCAR LOS VALORES CONFIGURADOS PARA EL POSFLAG
	//***********************************************
	getPosFlagOptions: function(){
		var d 	= $q.defer();
		var sbs = prismSessionInfo.get().subsidiarysid;
		var req=$http({
			method:"GET",
			url:"/v1/rest/posflag?cols=name,flag_no,option.flag_option,option.is_active&filter=(subsidiary_sid,eq,"+sbs+")",
			headers:{
				'Accept':"application/json",
				'Auth-Session': sessionStorage.getItem('PRISMAUTH')
			}
		})
		
		req.then(function(data){
			console.log(data);
			d.resolve(data);
		});
		return d.promise;
	},

	getCustBySid: function(cust_sid)
	{
		return getCustomerBySid(cust_sid);
	}
};

}];


var app = window.angular.module('prismPluginsEniac.service.PosFlagControlPrismService', [])
.service('PosFlagControlPrismService', PosFlagControlPrismService);
