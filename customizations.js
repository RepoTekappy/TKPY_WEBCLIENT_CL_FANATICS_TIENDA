(function(ng) {
    var dependencies = [];

    /*DO NOT MODIFY ABOVE THIS LINE!*/

    //Usage example:
    //dependencies.push('dependencyName');
	dependencies.push('prismPluginsEniac.service.PosFlagControlMain');
    dependencies.push('prismPluginsEniac.service.PosFlagControlPrismService');
    dependencies.push('prismPluginsEniac.controller.PosFlagControlCtrl');
    dependencies.push('prismPluginsSample.service.ModalNCReqInfCtrl');
    dependencies.push('prismPluginsSample.service.ModalYesNoCtrl');
    dependencies.push('prismPluginsSample.service.AlertCtrl');
    dependencies.push('prismPluginsEniac.service.ModalDepositCtrl');
    dependencies.push('prismPluginsEniac.service.DepositService');
	dependencies.push('prismPluginsEniac.service.ModalIRSSalesCtrl');
	dependencies.push('prismPluginsEniac.service.ItemReturnIRSCtrlPrismService');
	
	dependencies.push('prismPluginsEniac.service.MetodoPagoService');
	
	dependencies.push('prismPluginsEniac.service.SlipControlMain');
    dependencies.push('prismPluginsEniac.service.SlipControlPrismService');
	dependencies.push('prismPluginsEniac.controller.SlipControlCtrl');
	
	dependencies.push('prismPluginsEniac.service.VouControlMain');
    dependencies.push('prismPluginsEniac.service.VouControlPrismService');
	dependencies.push('prismPluginsEniac.controller.VouControlCtrl');

	dependencies.push('prismPluginsEniac.service.ppTransbankPaymentService');
    dependencies.push('prismPluginsEniac.service.modalppTBConfirmCtrl');
	
	//****** COORDENADAS ******//
	// dependencies.push('prismPluginsARPIS.service.ModalSolicitudCoordenadas');
	
	//****** OMNICANALIDAD******//
	/*dependencies.push('prismPluginsARPIS.pos.register.controllers.ARPISitemType');
	dependencies.push('prismPluginsARPIS.pos.register.controllers.ARPISposItemDetails');*/
	
	//****** FILA ACTIVA VYV ******//
	dependencies.push('prismPluginsVyV.pos.register.controllers.VyVitemType');
	dependencies.push('prismPluginsVyV.pos.register.controllers.vyvposItemDetails');
	dependencies.push('tekappyPlugins.logVenta');

    /*DO NOT MODIFY BELOW THIS LINE!*/
    ng.module('prismApp.customizations', dependencies, null);
})(angular);
