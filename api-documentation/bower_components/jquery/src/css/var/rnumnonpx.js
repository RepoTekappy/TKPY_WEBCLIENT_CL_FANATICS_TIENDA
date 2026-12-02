/*
==============================================================================================================

Copyright © 2020 Retail Pro International, LLC. - All Rights Reserved.
This source code is Proprietary and Confidential Information of Retail Pro International, LLC.

==============================================================================================================
*/

define([
	"../../var/pnum"
], function( pnum ) {
	return new RegExp( "^(" + pnum + ")(?!px)[a-z%]+$", "i" );
});
