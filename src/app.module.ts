import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver } from '@nestjs/apollo';
import type { ApolloDriverConfig } from '@nestjs/apollo';
import { ConfigModule } from '@nestjs/config';
import { ChatModule } from './chat/chat.module';
import { NutritionModule } from './nutrition/nutrition.module';
import { CrModule } from './cr/cr.module';

@Module({
  imports: [
    // 配置 GraphQL 模块
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true, // 使用内存模式，不生成文件
      sortSchema: true,
      playground: true,
      introspection: true,
    }),
    ConfigModule.forRoot({
      isGlobal: true, // 全局可用，无需在其他模块重复导入
      // envFilePath: '.env', // 指定 .env 路径（默认就是根目录）
    }),
    ChatModule,
    NutritionModule,
    CrModule,
  ],
})
export class AppModule {}
