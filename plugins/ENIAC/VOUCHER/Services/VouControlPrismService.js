//* V.1.

var VouControlPrismService = ['$q', '$http', '$cookieStore', 'ModelService','ModelService2', 'prismSessionInfo','NotificationService','ResourceNotificationService','$state','$uibModal','DocumentPersistedData',
function ($q, $http, $cookieStore, ModelService,ModelService2, prismSessionInfo,NotificationService,ResourceNotificationService,$state,$uibModal,DocumentPersistedData) {

return {
	
	//***********************************************
	//BUSCA LA CANTIDAD DE ITEMS EN EL DOC Y VALIDA SI ALCANZO EL MAXIMO
	//***********************************************
	CheckIfDocHaveMaxItem: function(sid,proceso){
		var d 	= $q.defer();
		
		
		ModelService2.get('Receiving',{sid:sid,cols:'*'}).then(function(data){
			var thisDocument= data[0];
			if (thisDocument.voutype==1)
			{
				var TotalItems= thisDocument.lineitems;
				if (proceso=='I')
					TotalItems= TotalItems+1;
				var MaxLineBol = sessionStorage.getItem("PFCONTROL_MAXLINEBOL");
				var MaxLineOtr = sessionStorage.getItem("PFCONTROL_MAXLINEOT");
				
				if (TotalItems<=MaxLineOtr)
					d.resolve(false);
				else
					d.resolve(true);
			}
			else
				d.resolve(false);
			
			
		});
		
		
		return d.promise;
	},

	putItem:function(vousid,vouItem) {
		//var defered = $q.defer();
		//var promise = defered.promise;
		var d 	= $q.defer();
		var reqCambioCantidad ={};

		if (vouItem.qty > vouItem.origqty)
		{
			reqCambioCantidad = {
				url: "/api/backoffice/receiving/"+vousid+"/recvitem/"+vouItem.sid+"?filter=rowversion,eq,"+vouItem.rowversion,
				method: "PUT",
				dataType: "json",
				data:{"data":[{"itemnote1":""+vouItem.qty+"", "qty":vouItem.origqty, "rowversion":vouItem.rowversion}]},
				headers: { "accept":"application/json, text/plain, version=2", "auth-session":sessionStorage.getItem("PRISMAUTH")}
				};
		}
		else
		{
			reqCambioCantidad = {
				url: "/api/backoffice/receiving/"+vousid+"/recvitem/"+vouItem.sid+"?filter=rowversion,eq,"+vouItem.rowversion,
				method: "PUT",
				dataType: "json",
				data:{"data":[{"itemnote1":""+vouItem.qty+"",  "rowversion":vouItem.rowversion}]},
				headers: { "accept":"application/json, text/plain, version=2", "auth-session":sessionStorage.getItem("PRISMAUTH")}
				};
		}

		
		  
		  
			$http(reqCambioCantidad).then(function (responseCambioCantidad) 
			{
				if (responseCambioCantidad.status==200)
				{
					//return 'OK';
					d.resolve(true);
				}	
				else
				{
					//return '';
					d.resolve(false);
				}
	
			},function (error) {
				//return '';
				d.resolve(false);
			});

		  
			return d.promise;
		 
  
		  
  
	  }
	
};

}];


var app = window.angular.module('prismPluginsEniac.service.VouControlPrismService', [])
.service('VouControlPrismService', VouControlPrismService);

