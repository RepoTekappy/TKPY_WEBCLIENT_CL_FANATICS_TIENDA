/**
 * V.1.0
 * ButtonHook corre antes de posTransactionTenderTransaction de Document
 * Chequea que las lineas del Invoice sean menor o igual al tope
 * Para enviar a pagar
 */
ButtonHooksManager.addHandler(['before_posTransactionTenderTransaction','before_posTransactionCash', 'before_posTransactionCreditCard','before_posTransactionCentralGiftCard','before_posTransactionGiftCertificate'],
  function($q,$log, ModelService,$http, Toast,PosFlagControlMain,DocumentPersistedData) {
		var deferred = $q.defer();
		var custID = DocumentPersistedData.BillToCustomerData.ID;		

		console.log('Revisando la cantidad de Lineas del Docunento SID:' + DocumentPersistedData.DocumentInformation.Sid); 
		PosFlagControlMain.CheckIfDocHaveMaxItem(DocumentPersistedData.DocumentInformation.Sid,'').then(function(resultado){
			if (resultado==false)
			{
				//if (custID !=""){
					PosFlagControlMain.ReturnDocInfo(DocumentPersistedData.DocumentInformation.Sid).then(function(dataDoc){
						if ((dataDoc.pos_flag1.substring(0, 2)!='39') && (custID ==""))
						{
							console.log('Documento sin Cliente'); 
							Toast.Error('Validacion','Debe seleccionar un Cliente para este tipo de Documento.');
							deferred.reject(); 
						}
						else
						{
							if ((dataDoc.transaction_total_amt>=0) &&(dataDoc.receipt_type==0) && (dataDoc.pos_flag1.substring(0, 2)!='61'))
								deferred.resolve();
							else if ((dataDoc.transaction_total_amt<0) &&(dataDoc.receipt_type==1) && (dataDoc.pos_flag1.substring(0, 2)=='61'))
								deferred.resolve();
							else 
							{
								console.log('Total del Documento y Tipo de Documento no es compatible. Total:' + dataDoc.transaction_total_amt + ', Tipo Venta:' + dataDoc.receipt_type); 
								Toast.Error('Validacion','El total del documento y el Tipo de Documento no coincide');
								deferred.reject(); 
							}	
						}	
						
					}).catch(function(err){
						console.log(err); 
						Toast.Error('Error','Error:' + err);
						deferred.reject();
					});
					
				//}
				//else
				//{
				//	console.log('Documento sin Cliente'); 
				//	Toast.Error('Validacion','Debe seleccionar al cliente por Defecto si el documento no tiene cliente asociado.');
					
				//	deferred.reject(); 
				//}
	
				
			}
			else
				{
				console.log('Maximo numero de lineas'); 
				Toast.Error('Validacion','Se ha exedido el máximo numero de líneas en el documento Max Bol:'+ sessionStorage.getItem("PFCONTROL_MAXLINEBOL") + ', Max Fac/NC:' +sessionStorage.getItem("PFCONTROL_MAXLINEOT")+ '. Elimine las que estan de más para poder procesar.');
				//deferred.resolve();
				deferred.reject(); 
			 }
		}).catch(function(err){
				console.log(err); 
				Toast.Error('Error','Error:' + err);
				deferred.reject();
			});
		return deferred.promise;	
  }
  
);