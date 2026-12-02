/*Hooks para controlar validacion, consumo y reversa de cupones*/

ButtonHooksManager.addHandler(['before_posTransactionTenderTransaction','before_posTransactionCash', 'before_posTransactionCreditCard','before_posTransactionCentralGiftCard','before_posTransactionGiftCertificate'],
  function($q,$log, ModelService,$http, Toast,PosFlagControlMain,DocumentPersistedData,alertService,$rootScope,$state) {
		var deferred = $q.defer();
		var existenCupones = false;	
		var documentSid = DocumentPersistedData.DocumentInformation.Sid;
		console.log("Validando cupon cloudpromo");
		
					
		ModelService.get('Document',{sid:documentSid,cols:'*,item.*,coupon.*,discount.*,item.discount.*'}).then(async function(data){
			
			var thisDocument= data[0];
			if(thisDocument.pos_flag1.substring(0,2) != "61"){
			
				var eliminadescuento = true;
				
				console.log(thisDocument);
				/*Elimando descuento anterior*/
				// var descuentos = thisDocument.discounts;
				// console.log(descuentos);
				// await descuentos.forEach(async (elemento)=>{
					// //console.log(elemento);
					// if(elemento.disc_reason == "DCTOFUNCIONARIO"){
						// var resp =  await $http({
							// url: elemento.link,
							// method: "delete",
							// dataType: "json",
							// data: {},
							// headers: { "accept": "text/json; charset=utf-8;","Auth-Session": sessionStorage.getItem("PRISMAUTH") }
						// }).then((response) => {
							
						// });
					// }	
				// });
			
							
				var cupones = thisDocument.coupons;
				console.log(cupones);
				if(cupones.length == 0 || thisDocument.bt_info1 == "" || thisDocument.bt_email == ""){
					console.log("no tiene cupones o no tiene rut o no tiene email");
					/*Ejecuto una eliminacion en caso de que se hayan aplicado algun cupon de funcionario y despues lo eliminaron*/
					for (let item of thisDocument.items) {
							var tieneDescuentoFuncionario = false;
							
							var descuentositem = item.discounts;
							
							console.log("item: ", item);
							
							//Sólo elimina cuando el item_type es 1 (de venta)
							if(item.item_type === 1){												
								//console.log("inicio foreach para ver si tiene descuento funcionario")
								for (let elementoDesc of descuentositem) {
									if(elementoDesc.disc_reason == "DCTOFUNCIONARIO"){
										console.log("eliminando "+elementoDesc.link)
										var resp = await $http({
											url: elementoDesc.link,
											method: "delete",
											dataType: "json",
											data: {},
											headers: { "accept": "text/json; charset=utf-8;","Auth-Session": sessionStorage.getItem("PRISMAUTH") }
										}).then((response) => {
											
										});
									}	
								}
							}							
					}
					deferred.resolve();
				}else{

					var contador = 0;				
					cupones.forEach(async (elemento)=>{
						
						contador = contador + 1;
						if(elemento.in_or_out == 1 &&  elemento.coupon_code.substring(0,5) == "FUNC_")	{

							let descuentoFinal = 0

							for (let item of thisDocument.items) {
								//console.log("Inicio");
								//console.log("Cupon");
								//console.log(item);
								var tieneDescuentoFuncionario = false;
								var descuentositem = item.discounts;
								
								//console.log("inicio foreach para ver si tiene descuento funcionario")
								descuentositem.forEach((elementoDesc)=>{
									if(elementoDesc.disc_reason == "DCTOFUNCIONARIO"){
										tieneDescuentoFuncionario = true;
									}	
								});
		
								descuentoFinal += calculoDescuentoFuncionario(tieneDescuentoFuncionario, item);
							}

							var rut_cp = "";
							
								const myArray = thisDocument.bt_info1.toUpperCase().split("-");
								rut_cp = myArray[0];
										
							
							const mensaje_cupon = {"amount": descuentoFinal,
												  "customer":{"code":rut_cp,
															  "type":"employee",
															  "email": thisDocument.bt_email.toLowerCase()		
															}
												  }
										
							var cupon = elemento.coupon_code.replace("FUNC_","");
							var data = {
											mensaje_cupon : mensaje_cupon,
											cupon: cupon	
										}

							var reqUploadSettings = {
												url: '/api-arpis/Api.php?url=getDescuentoFuncCloudPromo',
												method: "POST",
												dataType: "json",
												contentType: 'application/json',
												params: {
													"json": data
												},
												headers: {
													"accept": "application/json; charset=utf-8;"
												}
									}; 
							
							var respcupon = await $http(reqUploadSettings).then(async(response) => {
								console.log("respuesta cloudpromo");
								console.log(response);
								if (response.status == 200) {
									if(response.data.estado == "ok"){
										var respuesta = response.data.msg;
										console.log(respuesta);
										const json = JSON.parse(respuesta);		
										if (respuesta.includes("error")) {
										//if (false) {
										//  console.log("hay un error");
										  var errors = json.errors;
										  console.log(errors);
										  var modalOptions555 = {
											   closeButtonText: 'Cerrar',
											   headerText: 'Error Validación de Cupones',
											   bodyText1: errors[0].message,
											   bodyText2: ''
											};
											setTimeout(function () { waitingDialog.hide(); }, 0);
											alertService.showModal({}, modalOptions555)
											   .then(function (result) {
												   deferred.reject();
											   });
										} else {
											for (let item of thisDocument.items) {
												//console.log("Inicio");
												//console.log("Cupon");
												//console.log(item);
												var tieneDescuentoFuncionario = false;
												var descuentositem = item.discounts;
												
												//console.log("inicio foreach para ver si tiene descuento funcionario")
												descuentositem.forEach((elementoDesc)=>{
													if(elementoDesc.disc_reason == "DCTOFUNCIONARIO"){
														tieneDescuentoFuncionario = true;
													}	
												});

												if(!tieneDescuentoFuncionario){
													console.log("Aplicando descuento");
													console.log("Descuento original " + item.discount_perc);
													if(item.discount_perc == 0){
														var resp = await $http({
															url: item.link+'?filter=row_version,ge,'+item.row_version,
															method: "PUT",
															dataType: "json",
															data:[{manual_disc_value: 40, manual_disc_type: 1, manual_disc_reason : 'DCTOFUNCIONARIO', note5:cupon}],
															headers: { "accept": "text/json; charset=utf-8;" }
														}).then((response) => {
															console.log("termine llamado http");
															console.log(response);
														});
													}else{
														console.log("Descuento original " + item.discount_perc);
														var descuento_acumulado = 100-((((100-item.discount_perc)/100)*((100-40)/100))*100);
														console.log("Descuento descuento_acumulado " + descuento_acumulado);
														var resp = await $http({
															url: item.link+'?filter=row_version,ge,'+item.row_version,
															method: "PUT",
															dataType: "json",
															data:[{manual_disc_value: descuento_acumulado , manual_disc_type: 1, manual_disc_reason : 'DCTOFUNCIONARIO', note5:cupon}],
															headers: { "accept": "text/json; charset=utf-8;" }
														}).then((response) => {
															console.log("termine llamado http");
															console.log(response);
														});
													}	
												}else{
													console.log("item ya tiene descuento");
												}	

												console.log("Fin");
											}

											eliminadescuento = false;
											
											setTimeout(function() {
											  // Código a ejecutar después de cierto tiempo
											  console.log("Ha pasado 1,5 segundos");
											  $state.go($state.current,{},{reload:true});
											}, 1500);
											
					
										  Toast.Success(
												"Validación de Cupones",
												"El cupon se ha aplicado correctamente",
												0,
												true);
										  deferred.resolve();
										}
									}else{
										Toast.Error(
										"Validación de Cupones",
										response.data[0].errormsg,
										0,
										true);
									}			
									deferred.reject();
								} else {
									Toast.Error(
										"Validación de Cupones",
										response.data[0].errormsg,
										0,
										true);
									deferred.reject();
								}
							})
						}
						
						if(contador == cupones.length){
							deferred.resolve();
						}	
					});
					
				}
						
			}else{
				deferred.resolve();
			}		
		});

		return deferred.promise;	
  }
  
);




ButtonHooksManager.addHandler(['before_navPosTenderPrintUpdate'],
  function($q,$log, ModelService,$http, Toast,PosFlagControlMain,DocumentPersistedData,alertService,$rootScope,$state) {
		var deferred = $q.defer();
		var existenCupones = false;	
		var documentSid = DocumentPersistedData.DocumentInformation.Sid;
		console.log("Validando cupon cloudpromo");
		
		ModelService.get('Document',{sid:documentSid,cols:'*,item.*,coupon.*,discount.*'}).then(function(data){
			var thisDocument= data[0];
			console.log(thisDocument);
			
			if(thisDocument.pos_flag1.substring(0,2) != "61"){
				/*si es un documento de venta se consume cupon*/
				var cupones = thisDocument.coupons;
				console.log(cupones);
				if(cupones.length == 0 || thisDocument.bt_info1 == "" || thisDocument.bt_email == ""){
					console.log("no tiene cupones o no tiene rut o no tiene email");
					deferred.resolve();
				}else{
					var contador = 0;				
					cupones.forEach((elemento)=>{
						contador = contador + 1;
						if(elemento.in_or_out == 1 &&  elemento.coupon_code.substring(0,5) == "FUNC_")	{

							let descuentoFinal = 0

							for (let item of thisDocument.items) {
								//console.log("Inicio");
								//console.log("Cupon");
								//console.log(item);
								var tieneDescuentoFuncionario = false;
								var descuentositem = item.discounts;
								
								//console.log("inicio foreach para ver si tiene descuento funcionario")
								descuentositem.forEach((elementoDesc)=>{
									if(elementoDesc.disc_reason == "DCTOFUNCIONARIO"){
										tieneDescuentoFuncionario = true;
									}	
								});
		
								descuentoFinal += calculoDescuentoFuncionario(tieneDescuentoFuncionario, item);
							}

							var rut_cp = "";
							
								const myArray = thisDocument.bt_info1.toUpperCase().split("-");
								rut_cp = myArray[0];
								
								const mensaje_cupon = {"action": "U",
												       "amount": descuentoFinal,
													   "transaction": {
															"date": thisDocument.created_datetime,
															"store": thisDocument.store_code,
															"code": thisDocument.sid,
															"pos": 1,
															"number": thisDocument.fiscal_document_number,
															"transType": "sale",
															"attributes": []
														}
													}

										
							var cupon = elemento.coupon_code.replace("FUNC_","");
							var data = {
											mensaje_cupon : mensaje_cupon,
											cupon: cupon	
										}

							var reqUploadSettings = {
												url: '/api-arpis/Api.php?url=getConsumeCloudPromo',
												method: "POST",
												dataType: "json",
												contentType: 'application/json',
												params: {
													"json": data
												},
												headers: {
													"accept": "application/json; charset=utf-8;"
												}
									}; 
							
							$http(reqUploadSettings).then((response) => {
								console.log("respuesta cloudpromo");
								console.log(response);
								if (response.status == 200) {
									if(response.data.estado == "ok"){
										var respuesta = response.data.msg;
										console.log(respuesta);
										const json = JSON.parse(respuesta);		
										if (respuesta.includes("error")) {
										//if (false) {
										  console.log("hay un error");
										  var errors = json.errors;
										  console.log(errors);
										  var modalOptions555 = {
											   closeButtonText: 'Cerrar',
											   headerText: 'Error Validación de Cupones',
											   bodyText1: errors[0].message,
											   bodyText2: ''
											};
											setTimeout(function () { waitingDialog.hide(); }, 0);
											alertService.showModal({}, modalOptions555)
											   .then(function (result) {
												   deferred.reject();
											   });
										} else {

										  Toast.Success(
												"Validación de Cupones",
												"El cupon fue consumido exitosamente",
												0,
												true);
										  deferred.resolve();
										}
									}else{
										Toast.Error(
										"Validación de Cupones",
										response.data[0].errormsg,
										0,
										true);
									}			
									deferred.reject();
								} else {
									Toast.Error(
										"Validación de Cupones",
										response.data[0].errormsg,
										0,
										true);
									deferred.reject();
								}
							})
						}
						
						if(contador == cupones.length){
							deferred.resolve();
						}	
					});
					
				}
			}else{
				console.log("Anulando cupon");	
				documentSidRef = thisDocument.ref_sale_sid;
				ModelService.get('Document',{sid:documentSidRef,cols:'*,item.*,coupon.*,discount.*'}).then(function(data){
					var eliminadescuento = true;
					var thisDocumentRef= data[0];
					console.log(thisDocumentRef);

						
					var cupones = thisDocumentRef.coupons;
					console.log(cupones);
					if(cupones.length == 0 || thisDocumentRef.bt_info1 == "" || thisDocumentRef.bt_email == ""){
						console.log("no tiene cupones o no tiene rut o no tiene email");
						deferred.resolve();
					}else{
						var contador = 0;				
						cupones.forEach((elemento)=>{
							contador = contador + 1;
							if(elemento.in_or_out == 1 &&  elemento.coupon_code.substring(0,5) == "FUNC_")	{
								let descuentoFinal = 0

								for (let item of thisDocumentRef.items) {
									//console.log("Inicio");
									//console.log("Cupon");
									//console.log(item);
									var tieneDescuentoFuncionario = false;
									var descuentositem = item.discounts;
									
									//console.log("inicio foreach para ver si tiene descuento funcionario")
									descuentositem.forEach((elementoDesc)=>{
										if(elementoDesc.disc_reason == "DCTOFUNCIONARIO"){
											tieneDescuentoFuncionario = true;
										}	
									});
			
									descuentoFinal += calculoDescuentoFuncionario(tieneDescuentoFuncionario, item);
								}

								var rut_cp = "";
							
								const myArray = thisDocumentRef.bt_info1.toUpperCase().split("-");
								rut_cp = myArray[0];
										
						
							const mensaje_cupon = {"amount": descuentoFinal,
													"customer":{"code":rut_cp,
														  "type":"employee",
														  "email": thisDocumentRef.bt_email.toLowerCase()		
														},
													"transaction": {
															"date": thisDocumentRef.created_datetime,
															"store": thisDocumentRef.store_code,
															"code": thisDocumentRef.sid,
															"pos": 1,
															"number": thisDocumentRef.fiscal_document_number,
															"transType": "sale",
															"attributes": []
														}	
												   }
								
											
								var cupon = elemento.coupon_code.replace("FUNC_","");
								var data = {
												mensaje_cupon : mensaje_cupon,
												cupon: cupon	
											}

								var reqUploadSettings = {
													url: '/api-arpis/Api.php?url=getReversaCloudPromo',
													method: "POST",
													dataType: "json",
													contentType: 'application/json',
													params: {
														"json": data
													},
													headers: {
														"accept": "application/json; charset=utf-8;"
													}
										}; 
								
								$http(reqUploadSettings).then((response) => {
									console.log("respuesta cloudpromo");
									console.log(response);
									if (response.status == 200) {
										if(response.data.estado == "ok"){
											var respuesta = response.data.msg;
											console.log(respuesta);
											const json = JSON.parse(respuesta);		
											if (respuesta.includes("error")) {
											//if (false) {
											  console.log("hay un error");
											  var errors = json.errors;
											  console.log(errors);
											  var modalOptions555 = {
												   closeButtonText: 'Cerrar',
												   headerText: 'Error Validación de Cupones',
												   bodyText1: errors[0].message,
												   bodyText2: ''
												};
												setTimeout(function () { waitingDialog.hide(); }, 0);
												alertService.showModal({}, modalOptions555)
												   .then(function (result) {
													   deferred.reject();
												   });
											} else {
			
						
											  Toast.Success(
													"Validación de Cupones",
													"El cupon se ha reversado correctamente",
													0,
													true);
											  deferred.resolve();
											}
										}else{
											Toast.Error(
											"Validación de Cupones",
											response.data[0].errormsg,
											0,
											true);
										}			
										deferred.reject();
									} else {
										Toast.Error(
											"Validación de Cupones",
											response.data[0].errormsg,
											0,
											true);
										deferred.reject();
									}
								})
							}
							
							if(contador == cupones.length){
								deferred.resolve();
							}	
						});
						
					}
								
							
				});
			}			
		});

		return deferred.promise;	
		
  }
  
);

const calculoDescuentoFuncionario =  (habilitado, item) => {
	console.log("item: ", item);
	if(!habilitado){
		console.log("Aplicando descuento");
		console.log("Descuento original " + item.discount_perc);
		if(item.discount_perc == 0){
			return  (40 / 100) * item.price * item.quantity;
		}else{
			console.log("Descuento original " + item.discount_perc);
			var descuento_acumulado = 100-((((100-item.discount_perc)/100)*((100-40)/100))*100);
			console.log("Descuento descuento_acumulado " + descuento_acumulado);
			console.log("calculo precio con descuento: ", (descuento_acumulado / 100) * item.price * item.quantity);
			return (descuento_acumulado / 100) * item.price * item.quantity;
		}	
	}else{
		console.log("item ya tiene descuento");
		return 0;
	}		
	
}