import { TaonCmsContentEntity } from '../taon-cms-content/taon-cms-content.entity';
import { ClassHelpers, TaonBaseMigration, TaonMigration } from 'taon/src';
import { QueryRunner, TableColumn } from 'taon-typeorm/src';

@TaonMigration({
  className: 'CmsContext_1796597945190_addYoutubeVideoFields',
})
export class CmsContext_1796597945190_addYoutubeVideoFields extends TaonBaseMigration {
  async up(queryRunner: QueryRunner): Promise<void> {
    const table = ClassHelpers.getName(TaonCmsContentEntity);
    for (const name of ['youtubeVideoId', 'youtubeVideoUrl']) {
      if (!(await queryRunner.hasColumn(table, name))) {
        await queryRunner.addColumn(
          table,
          new TableColumn({
            name,
            type: 'varchar',
            isNullable: true,
          }),
        );
      }
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const table = ClassHelpers.getName(TaonCmsContentEntity);
    for (const name of ['youtubeVideoUrl', 'youtubeVideoId']) {
      if (await queryRunner.hasColumn(table, name)) {
        await queryRunner.dropColumn(table, name);
      }
    }
  }
}
