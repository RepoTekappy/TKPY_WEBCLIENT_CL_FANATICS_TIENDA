//* V.1.

var VouControlMain = ['$q','$state','VouControlPrismService','NotificationService',
function ($q,$state,VouControlPrismService,NotificationService) {



return {
		
	//**********************
	//VALIDA SI PUEDE INSERTAR EL ITEM
	//**********************
	CheckIfDocHaveMaxItem: function(sid,proceso){
		return VouControlPrismService.CheckIfDocHaveMaxItem(sid,proceso);
	},
	//**********************
	//Actualiza la Info del Item de un Voucher
	//**********************
	UpdateItem: function(vousid,vouItem){
		var d = $q.defer();	
		VouControlPrismService.putItem(vousid,vouItem).then(function(resultado){
			d.resolve(resultado);
		});
/*
		$q.all([d.promise]).then(function(r){
			//d.resolve(r);
			//return d.promise;
			return r;
			
		});
*/
		return d.promise;
	}
};

}];


var app = window.angular.module('prismPluginsEniac.service.VouControlMain', [])
.service('VouControlMain', VouControlMain);
