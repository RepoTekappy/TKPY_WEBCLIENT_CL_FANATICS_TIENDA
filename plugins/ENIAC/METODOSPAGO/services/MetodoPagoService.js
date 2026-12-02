//* V.1.

var MetodoPagoService = ['$q', 'ModelService',
function ($q, ModelService) {

return {
	
	//***********************************************
	//BUSCA LA CANTIDAD DE ITEMS EN EL DOC Y VALIDA SI ALCANZO EL MAXIMO
	//***********************************************
	OrigenDevolucion: function (posFlag,SIDDoc,comment1) {
		var d 	= $q.defer();
		if (posFlag=="61")
		{
			if (((comment1!='') && (comment1!=null)) && ((SIDDoc=='') || (SIDOriginalSale==null))) //ES UN RETURN DE IRS
			{
				var FormaPagoDocOriginal= comment1.split(';')[6];
				if (FormaPagoDocOriginal=='MPOnline') 
					d.resolve(true);
				else
					d.resolve(false);
			}
			else
			{
				var SIDOriginalSale= SIDDoc;
				var OrigDocParam = {
					sid: SIDOriginalSale,
					cols: '*'
				};
				if ((SIDOriginalSale!=null) && (SIDOriginalSale!=""))
				{
					ModelService.get('Document', OrigDocParam).then(function (dataDocOrig) {
						if (dataDocOrig!=undefined)
						{
							if ((dataDocOrig[0].comment2=="SHOPIFY") ||  (dataDocOrig[0].comment2=="MULTIVENDE"))
								d.resolve(true);
							else
								d.resolve(false);
						}
						else
							d.resolve(false);
						
					});
				}
				else
					d.resolve(false);
				
			}
			
			
		}
		else
			d.resolve(false);

		return d.promise;
		
	}

	
};



}];


var app = window.angular.module('prismPluginsEniac.service.MetodoPagoService', [])
.service('MetodoPagoService', MetodoPagoService);
