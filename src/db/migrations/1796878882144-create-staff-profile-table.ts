import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateStaffProfileTable1796878882144 implements MigrationInterface {
  name = 'CreateStaffProfileTable1796878882144';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "staff_profiles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "first_name" character varying(100) NOT NULL, "last_name" character varying(100) NOT NULL, "phone" character varying(30), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "REL_223deb3f390b28562fad70eefe" UNIQUE ("user_id"), CONSTRAINT "PK_6d4c6c0b447e39147b4a6dcbede" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "staff_profiles" ADD CONSTRAINT "FK_223deb3f390b28562fad70eefed" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "staff_profiles" DROP CONSTRAINT "FK_223deb3f390b28562fad70eefed"`,
    );
    await queryRunner.query(`DROP TABLE "staff_profiles"`);
  }
}
