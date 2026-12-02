//* V.1.
var SlipControlListener = ['ModelEvent','$http','prismSessionInfo','SlipControlMain','Toast', function(ModelEvent,$http,prismSessionInfo,SlipControlMain,Toast) {

	
	//*****************************
	//ANTES DE INSERTAR EL ITEM
	//*****************************
	var handlerBeforeInsertItem= function($q, item){
        var d = $q.defer();	
		console.log('Before insert Item');
		
		 SlipControlMain.CheckIfDocHaveMaxItem(item.slipsid,'I').then(function(resultado){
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

	
	ModelEvent.addListener('SlipItem', 'onBeforeInsert', handlerBeforeInsertItem);
	
 }];
 
 ConfigurationManager.addHandler(SlipControlListener);