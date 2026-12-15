/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { attr, fk } from 'redux-orm';

import BaseModel from './BaseModel';
import ActionTypes from '../constants/ActionTypes';

export default class extends BaseModel {
  static modelName = 'LabelGroup';

  static fields = {
    id: attr(),
    position: attr(),
    name: attr(),
    isExclusive: attr({
      getDefault: () => false,
    }),
    boardId: fk({
      to: 'Board',
      as: 'board',
      relatedName: 'labelGroups',
    }),
    projectId: fk({
      to: 'Project',
      as: 'project',
      relatedName: 'labelGroups',
    }),
  };

  static reducer({ type, payload }, LabelGroup) {
    switch (type) {
      case ActionTypes.LOCATION_CHANGE_HANDLE:
      case ActionTypes.CORE_INITIALIZE:
      case ActionTypes.USER_UPDATE_HANDLE:
      case ActionTypes.PROJECT_UPDATE_HANDLE:
      case ActionTypes.PROJECT_MANAGER_CREATE_HANDLE:
      case ActionTypes.BOARD_MEMBERSHIP_CREATE_HANDLE:
        if (payload.labelGroups) {
          payload.labelGroups.forEach((labelGroup) => {
            LabelGroup.upsert(labelGroup);
          });
        }

        break;
      case ActionTypes.SOCKET_RECONNECT_HANDLE:
        LabelGroup.all().delete();

        if (payload.labelGroups) {
          payload.labelGroups.forEach((labelGroup) => {
            LabelGroup.upsert(labelGroup);
          });
        }

        break;
      case ActionTypes.BOARD_FETCH__SUCCESS:
        if (payload.labelGroups) {
          payload.labelGroups.forEach((labelGroup) => {
            LabelGroup.upsert(labelGroup);
          });
        }

        break;
      case ActionTypes.LABELS_FETCH__SUCCESS:
        LabelGroup.all().delete();

        if (payload.labelGroups) {
          payload.labelGroups.forEach((labelGroup) => {
            LabelGroup.upsert(labelGroup);
          });
        }

        break;
      case ActionTypes.LABEL_GROUP_CREATE:
      case ActionTypes.LABEL_GROUP_CREATE_HANDLE:
      case ActionTypes.LABEL_GROUP_UPDATE__SUCCESS:
      case ActionTypes.LABEL_GROUP_UPDATE_HANDLE:
        LabelGroup.upsert(payload.labelGroup);

        break;
      case ActionTypes.LABEL_GROUP_CREATE__SUCCESS:
        LabelGroup.withId(payload.localId).delete();
        LabelGroup.upsert(payload.labelGroup);

        break;
      case ActionTypes.LABEL_GROUP_CREATE__FAILURE:
        LabelGroup.withId(payload.localId).delete();

        break;
      case ActionTypes.LABEL_GROUP_UPDATE:
        LabelGroup.withId(payload.id).update(payload.data);

        break;
      case ActionTypes.LABEL_GROUP_DELETE:
        LabelGroup.withId(payload.id).deleteWithRelated();

        break;
      case ActionTypes.LABEL_GROUP_DELETE__SUCCESS:
      case ActionTypes.LABEL_GROUP_DELETE_HANDLE: {
        const labelGroupModel = LabelGroup.withId(payload.labelGroup.id);

        if (labelGroupModel) {
          labelGroupModel.deleteWithRelated();
        }

        break;
      }
      default:
    }
  }

  deleteRelated() {
    this.labels.toModelArray().forEach((labelModel) => {
      labelModel.update({
        groupId: null,
      });
    });
  }

  deleteWithRelated() {
    this.deleteRelated();
    this.delete();
  }
}
