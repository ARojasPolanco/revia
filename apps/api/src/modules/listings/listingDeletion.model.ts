import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../../config/database.js';

export class ListingDeletion extends Model<
  InferAttributes<ListingDeletion>,
  InferCreationAttributes<ListingDeletion>
> {
  declare id: CreationOptional<string>;
  declare listingId: string;
  declare sellerId: string;
  declare categoryId: CreationOptional<string | null>;
  declare listingTitle: string;
  declare priceArs: number;
  declare reasonCode: string;
  declare reasonNote: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}

ListingDeletion.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: 'deletion_id',
    },
    listingId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
    },
    sellerId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    listingTitle: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    priceArs: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    reasonCode: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    reasonNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    createdAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'listing_deletions',
    underscored: true,
    timestamps: true,
    updatedAt: false,
  }
);
