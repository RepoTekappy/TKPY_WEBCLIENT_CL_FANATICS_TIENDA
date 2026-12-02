//* V.1.

var SlipControlMain = ['$q','$state','SlipControlPrismService','NotificationService',
function ($q,$state,SlipControlPrismService,NotificationService) {



return {
		
	//**********************
	//VALIDA SI PUEDE INSERTAR EL ITEM
	//**********************
	CheckIfDocHaveMaxItem: function(sid,proceso){
		return SlipControlPrismService.CheckIfDocHaveMaxItem(sid,proceso);
	},
	//**********************
	//CreaSLip
	//**********************
	CreateSLIP: function(lstItemsToSLIP,fromstoresid,sbssid,tostoresid,trackingNo){
		var d = $q.defer();	
		SlipControlPrismService.CreateSlip(lstItemsToSLIP,fromstoresid,sbssid,tostoresid,trackingNo).then(function(resultado){
			if (resultado!="")
			{
				SlipControlPrismService.CloseSlip(resultado).then(function(resultadoCloseSLIP){
					d.resolve(resultadoCloseSLIP);
				});
				
			}
			
		});
/*
		$q.all([d.promise]).then(function(r){
			//d.resolve(r);
			//return d.promise;
			return r;
			
		});
*/
		return d.promise;
	},
	UpdateSlipItem: function(SlipSID,LineNo,TED){
		var d = $q.defer();	
		SlipControlPrismService.UpdateItemSlip(SlipSID,LineNo,TED).then(function(resultadoUpdateSLIPItem){
			d.resolve(resultadoUpdateSLIPItem);
		});
				
			
	
		return d.promise;
	}
	
		
};

}];


var app = window.angular.module('prismPluginsEniac.service.SlipControlMain', [])
.service('SlipControlMain', SlipControlMain);
