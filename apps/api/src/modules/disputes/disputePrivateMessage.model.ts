import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../../config/database.js';

export class DisputePrivateMessage extends Model<
  InferAttributes<DisputePrivateMessage>,
  InferCreationAttributes<DisputePrivateMessage>
> {
  declare id: CreationOptional<string>;
  declare disputeId: string;
  declare partyUserId: string;
  declare senderId: string;
  declare senderRole: string;
  declare body: string;
  declare readAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
}

DisputePrivateMessage.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: 'message_id',
    },
    disputeId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    partyUserId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    senderId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    senderRole: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    readAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    createdAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'dispute_private_messages',
    underscored: true,
    timestamps: true,
    updatedAt: false,
  }
);
