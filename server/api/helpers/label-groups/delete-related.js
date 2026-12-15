/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports = {
  inputs: {
    recordOrRecords: {
      type: 'ref',
      required: true,
    },
  },

  async fn(inputs) {
    let labelGroupIdOrIds;
    if (_.isPlainObject(inputs.recordOrRecords)) {
      ({
        recordOrRecords: { id: labelGroupIdOrIds },
      } = inputs);
    } else if (_.every(inputs.recordOrRecords, _.isPlainObject)) {
      labelGroupIdOrIds = sails.helpers.utils.mapRecords(inputs.recordOrRecords);
    }

    await Label.update({ groupId: labelGroupIdOrIds }).set({ groupId: null });

    await LabelGroup.qm.delete({
      id: labelGroupIdOrIds,
    });
  },
};
