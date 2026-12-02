/*
==============================================================================================================

Copyright © 2020 Retail Pro International, LLC. - All Rights Reserved.
This source code is Proprietary and Confidential Information of Retail Pro International, LLC.

==============================================================================================================
*/

define(function() {
	return function( elem ) {
		return elem.ownerDocument.defaultView.getComputedStyle( elem, null );
	};
});
