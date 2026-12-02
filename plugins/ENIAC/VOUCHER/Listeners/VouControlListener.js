//* V.1.
var VouControlListener = ['ModelEvent','$http','prismSessionInfo','VouControlMain','Toast', function(ModelEvent,$http,prismSessionInfo,VouControlMain,Toast) {

	
	//*****************************
	//ANTES DE INSERTAR EL ITEM
	//*****************************
	var handlerBeforeInsertItem= function($q, item){
        var d = $q.defer();	
		console.log('Before insert Item');
		
		 VouControlMain.CheckIfDocHaveMaxItem(item.vousid,'I').then(function(resultado){
			if (resultado==false)
				d.resolve();
			else
				{
			console.log('Maximo numero de lineas'); 
			Toast.Error('Validacion','Maximo numero de Items en el documento');
			d.resolve();
			//d.reject(); 
		 }
		}).catch(function(err){
			console.log(err); 
			Toast.Error('Validacion','Maximo numero de Items en el documento');
			d.reject();
		});
		return d.promise;
	};

	
	ModelEvent.addListener('Recvitem', 'onBeforeInsert', handlerBeforeInsertItem);
	
 }];
 
 ConfigurationManager.addHandler(VouControlListener);