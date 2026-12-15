const removeSingleSignOn = require('./20260807120000_remove_single_sign_on_support');

module.exports.up = removeSingleSignOn.down;
module.exports.down = removeSingleSignOn.up;
