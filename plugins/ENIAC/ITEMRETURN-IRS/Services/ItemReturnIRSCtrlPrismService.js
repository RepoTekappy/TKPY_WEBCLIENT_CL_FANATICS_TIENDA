//* V.1.

var ItemReturnIRSCtrlPrismService = ['$q', 'ModelService',
function ($q,ModelService) {

return {
	
	//***********************************************
	//Arma string con info del producto a insertar
	//***********************************************
	BuscarYCompletarDatoItem: function(strALU,SBSsid,strCantidad,strPrecio,strTiendaOrig,strInfoOMS,strTipoPagoOrig,strFechaFactura){
		//var d 	= $q.defer();
		
		
		return ModelService.get("Inventory", {
								filter: '(alu,eq,'+strALU+')AND(subsidiary_sid,eq,'+ SBSsid +')',
								cols:'sid,Description1'
							}).then(function(dataItem) {
								if (dataItem.length>0)
								{
									var Item=dataItem[0];
									var ItemSID= Item.sid;
									var ItemDesc1=Item.description1;

									return (ItemSID + '|' + ItemDesc1 + '|' + strALU + '|' + strCantidad + '|' + strPrecio + '|' + strTiendaOrig + '|' + strInfoOMS+ '|' + strTipoPagoOrig + '|' + strFechaFactura);
									

								}
								else
								{
									//$scope.modalOptions.errorValidacion+="El Item:" + strALU + " no fue encontrado en el maestro de productos actual. ";
									return ("El Item:" + strALU + " no fue encontrado en el maestro de productos actual. ");
								}
							});
			
			//if (TotalItems<=MaxLineOtr)
			//	d.resolve(false);
			//else
			//	d.resolve(true);
			
		//});
		
		
		//return d.promise;
	}
};



}];


var app = window.angular.module('prismPluginsEniac.service.ItemReturnIRSCtrlPrismService', [])
.service('ItemReturnIRSCtrlPrismService', ItemReturnIRSCtrlPrismService);
