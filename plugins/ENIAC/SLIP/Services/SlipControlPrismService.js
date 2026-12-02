//* V.1.

var SlipControlPrismService = ['$q', '$http', '$cookieStore', 'ModelService','ModelService2', 'prismSessionInfo','NotificationService','ResourceNotificationService','$state','$uibModal','DocumentPersistedData',
function ($q, $http,$log, $cookieStore, ModelService,ModelService2, prismSessionInfo,NotificationService,ResourceNotificationService,$state,$uibModal,DocumentPersistedData) {

return {
	
	//***********************************************
	//BUSCA LA CANTIDAD DE ITEMS EN EL DOC Y VALIDA SI ALCANZO EL MAXIMO
	//***********************************************
	CheckIfDocHaveMaxItem: function(sid,proceso){
		var d 	= $q.defer();
		
		
		ModelService.get('Transferslip',{sid:sid,cols:'*'}).then(function(data){
			var thisDocument= data[0];
			var TotalItems= thisDocument.lineitems;
			if (proceso=='I')
				TotalItems= TotalItems+1;
			var MaxLineBol = sessionStorage.getItem("PFCONTROL_MAXLINEBOL");
			var MaxLineOtr = sessionStorage.getItem("PFCONTROL_MAXLINEOT");
			
			if (TotalItems<=MaxLineOtr)
				d.resolve(false);
			else
				d.resolve(true);
			
		});
		
		
		return d.promise;
	},

	CreateSlip:function(lstItemsToSLIP,fromstoresid,sbssid,tostoresid,trackingNo){
		//var defered = $q.defer();
		//var promise = defered.promise;
		var d 	= $q.defer();
  
		if (trackingNo!=null)
		     trackingNo= "D-"+trackingNo;
		else
		     trackingNo= "D";
			 
		var reqCreaSlipHeader = {
		  url: "/api/backoffice/transferslip",
		  method: "POST",
		  dataType: "json",
		  data:{"data":[{"originapplication":"RProPlugIn", "status":3, "insbssid":sbssid,"instoresid":tostoresid,"outstoresid":fromstoresid,"carriername":"DISCREPANCIA","trackingno":trackingNo}]},
		  headers: { "accept":"application/json, text/plain, version=2", "auth-session":sessionStorage.getItem("PRISMAUTH")}
		  };

		  
			$http(reqCreaSlipHeader).then(function (responseCreaSlipHeader) 
			{
				if (responseCreaSlipHeader.status==200)
				{
					var sidSLIP= responseCreaSlipHeader.data.data[0].sid;
					var blnContinuarCreacionItem=true;
					var promiseArr=[];
					var arrItemToSLIP = lstItemsToSLIP.split(';');
					var i=0;
					do{
						var itemSID = arrItemToSLIP[i].split('|')[0];
						var itemQTY = arrItemToSLIP[i].split('|')[1];
						var intItemQTY=0;
						try {
							intItemQTY = parseInt(itemQTY);
						} catch (error) {}

						var reqCreaSlipItem = {
							url: "/api/backoffice/transferslip/"+sidSLIP+"/slipitem",
							method: "POST",
							dataType: "json",
							data:{"data":[{"originapplication":"RProPlugIn", "itemsid":itemSID, "slipsid":sidSLIP,"qty":intItemQTY}]},
							headers: { "accept":"application/json, text/plain, version=2", "auth-session":sessionStorage.getItem("PRISMAUTH")}
							};
						
							promiseArr.push($http(reqCreaSlipItem).then(function (responseCreaSlipItem){
								if (responseCreaSlipItem.status==200)
								{
									d.resolve(sidSLIP);
									
								}
								else
								{
									d.reject();
								}
							}));	
							i=i+1;
				
							if (arrItemToSLIP.length <=i){
								blnContinuarCreacionItem=false;
							}
					}while(blnContinuarCreacionItem==true);
					$q.all([promiseArr.promise]).then(function(ResultUpdateItem){
						return ResultUpdateItem;
						
					});

				}	
				else
				{
					//return '';
					d.reject();
				}
	
			},function (error) {
				//return '';
				d.reject();
			});

		  
			return d.promise;
		 
  
		  
  
	  },
	  CloseSlip:function(sidSLIP){
		var d 	= $q.defer();
		ModelService.get('Transferslip', { sid: sidSLIP, cols: 'sid,rowversion,vousid' })
				.then(function(SLIPDoc)
				{
					var slip = SLIPDoc[0];
					var reqUpdateSLIP = {
						url: "/api/backoffice/transferslip/"+sidSLIP,
						method: "PUT",
						dataType: "json",
						data:{"data":[{"rowversion":slip.rowversion, "status":4}]},
						headers: { "accept":"application/json, text/plain, version=2", "auth-session":sessionStorage.getItem("PRISMAUTH")}
						};

						$http(reqUpdateSLIP).then(function (responseUpdateSLIP){
							if (responseUpdateSLIP.status==200)
							{
								ModelService.get('Transferslip', { sid: sidSLIP, cols: 'sid,vousid' })
								.then(function(SLIPClosedDoc){
									var slipClosed = SLIPDoc[0];
									var VouSID= slipClosed.vousid;
									if (VouSID!="")
									{
										var reqUpdateASN = {
											url: "/api/backoffice/receiving/"+VouSID,
											method: "PUT",
											dataType: "json",
											data:{"data":[{"rowversion":1, "reviewnote":"DEV POR DISCREPANCIA"}]},
											headers: { "accept":"application/json, text/plain, version=2", "auth-session":sessionStorage.getItem("PRISMAUTH")}
											};
											$http(reqUpdateASN).then(function (responseUpdateASN){
												$log.log( new Date().getHours()+ ':' + new Date().getMinutes() + ":" + new Date().getSeconds() + " - Actualizo el ASN con la NOTA. VOUSID: " + VouSID);
											});
									}
									
								});
								d.resolve(true);
							}
							else
							{
								d.resolve(false);
							}
						});
						
				});
				return d.promise;
	},
	UpdateItemSlip:function(SlipSID,LineNo,TED){
		var d 	= $q.defer();
		var TED1="";
		var TED2="";
		var TED3="";
		if (TED.length>350)
		{
			TED1=TED.substring(0, 350);
			TED2 = TED.substring(350);
			if (TED2.length>350)
			{
				TED3=TED2.substring(350);
				TED2=TED2.substring(0, 350);
			}
		}
		else
			TED1=TED;


		var reqGETSlipItem = {
			url: "/api/backoffice/transferslip/"+SlipSID+"/slipitem",
			method: "GET",
			dataType: "json",
			cols:"rowversion,sid",
			filter:"(itempos,eq,"+LineNo+")",
			headers: { "accept":"application/json, text/plain, version=2", "auth-session":sessionStorage.getItem("PRISMAUTH")}
			};
			$http(reqGETSlipItem).then(function (responseGETSlipItem){
				var rowVersion= responseGETSlipItem.data.data[0].rowversion;
				var UpdateSlipItem = {
					url: "/api/backoffice/transferslip/"+SlipSID+"/slipitem/"+responseGETSlipItem.data.data[0].sid,
					method: "PUT",
					dataType: "json",
					data:{"data":[{"rowversion":rowVersion, "itemnote8":TED1, "itemnote9":TED2,"itemnote10":TED3}]},
					headers: { "accept":"application/json, text/plain, version=2", "auth-session":sessionStorage.getItem("PRISMAUTH")}
					};
					$http(UpdateSlipItem).then(function (responseUpdateSlipItem){
						if (responseUpdateSlipItem.status==200)
						{
							d.resolve();	
						}
						else
						{
							d.reject();
						}
					});
				
			});
		
		return d.promise;
	}
};



}];


var app = window.angular.module('prismPluginsEniac.service.SlipControlPrismService', [])
.service('SlipControlPrismService', SlipControlPrismService);
