 

# NestJs 简介

NestJs 基于 typescript 编写并且结合了 OOP（面向对象）、FP（函数式）、FRP（函数响应式）可扩展 NodeJs 框架，设计灵感参照 Augular、Java Spring（IOC），我们也可以理解为 NestJs 是 NodeJs 版的 Spring 宽家

NestJs 架构底层 HTTP 默认是基于 Express 实现的，从技术上讲，NestJs 可以创建适配器后使用任何 Node HTTP 框架

有两个支持开箱即用的 HTTP 平台：express 和 fastify

## 核心思想

提供一个层与层直接的耦合度极小，抽象化极高的一个架构

## Nest vs Next

Nest

- Nest.js 适用于构建大型、复杂的后端应用，微服务
- 强调服务器端和后端开发，同时提供模块化和可扩展的方法

Next

- 网站应用开发、React 项目，擅长创建以前端为中心的应用程序
- 专注于服务器端渲染和静态网站创建

# 环境及命令

## 全局安装 cli

`npm i -g @nestjs/cli`

## 创建新项目

`nest new project-name`

## 帮助命令

`nest --help`

## 其它命令

nest g [命令] [文件夹名]

```
│ name          │ alias       │ description                                  │
------------------------------------------------------------------------------
│ application   │ application │ Generate a new application workspace         │
│ class         │ cl          │ Generate a new class                         │
│ configuration │ config      │ Generate a CLI configuration file            │
│ controller    │ co          │ Generate a controller declaration            │
│ decorator     │ d           │ Generate a custom decorator                  │
│ filter        │ f           │ Generate a filter declaration                │
│ gateway       │ ga          │ Generate a gateway declaration               │
│ guard         │ gu          │ Generate a guard declaration                 │
│ interceptor   │ itc         │ Generate an interceptor declaration          │
│ interface     │ itf         │ Generate an interface                        │
│ library       │ lib         │ Generate a new library within a monorepo     │
│ middleware    │ mi          │ Generate a middleware declaration            │
│ module        │ mo          │ Generate a module declaration                │
│ pipe          │ pi          │ Generate a pipe declaration                  │
│ provider      │ pr          │ Generate a provider declaration              │
│ resolver      │ r           │ Generate a GraphQL resolver declaration      │
│ resource      │ res         │ Generate a new CRUD resource                 │
│ service       │ s           │ Generate a service declaration               │
│ sub-app       │ app         │ Generate a new application within a monorepo
```

## VSCode - Vscode NestJs Snippets 插件

# 控制 API 版本号

1. 在 main.ts，app 上使用 enableVersioning

```ts
// 开启 API 版本号，这里选择 URI 方式
app.enableVersioning({
    type: VersioningType.URI, // HEADER、MEDIA_TYPE、CUSTOM
});
```

2. 在要控制的版本号的 controller 中，修改参数
- 控制某个 controller 所有 api 的版本

```ts
// http://localhost:3000
// http://localhost:3000/user/1
// @Controller('user')

// http://localhost:3000/v1/user
// http://localhost:3000/v1/user/1
// http://localhost:3000/v1/user/xxx/xxx
@Controller({
    path: 'user',
    version: '1',
})
export class UserController {}
```

- 控制单个 api 的 版本

```ts
// http://localhost:3000/v1/user
@Get()
@Version('1')
findAll() {}

// http://localhost:3000/v2/user/123
@Get(':id')
@Version('2')
findOne(@Param('id') id: string) {}
```

# Controller 控制器

```ts
@Controller() // 访问 /

@Controller('xxx') // 控制路由， /xxx 访问
export class ListController {
    constructor() {}

    // 支持 pattern 模式
    @Get('a*b') // /abb， /a1b ...
}
```

## 获取请求参数

### GET searchParams

例如：http://localhost:3000/user?name=xxx

#### Reqest 方式

```ts
@Get()
findAll(@Request() req) {
  console.log(req.query); // { name: 'xxx' }
  return xxx
}
```

#### Query 方式

```ts
@Get()
findAll(@Query() query) {
  console.log(query); // { name: 'xxx' }
  return this.userService.findAll();
}
```

同时， @Query() 可以直接选取 searchParams 中的某一个参数，@Query('name')

```ts
@Get()
findAll(@Query('name') name) {
  console.log(name); // name 的值
  return this.userService.findAll();
}
```

### pathname 上获取动态参数

http://localhost:3000/user/123

#### Request 方式

```ts
@Get(':id')
findOne(@Request() req) {
  console.log(req.params.id)
  return this.userService.findOne(+id); // id 为 '123'
}
```

#### Param 方式

```ts
@Get(':id')
findOne(@Param('id') id: string) {
  return this.userService.findOne(+id); // id 为 '123'
}
```

### POST

#### Request 方式

```ts
@Post()
create(@Request() req) {
  console.log(req.body);
  return 'success';
}
```

#### Body 方式

```ts
@Post()
create(@Body() body) {
  console.log(body)
  return 'success';
}
```

同时， @Body() 可以直接选取 body 中的某一个参数，@Body('name')

```ts
@Post()
create(@Body('name') name, @Body('age') age) {
  console.log(name, age);
  return 'success';
}
```

### 总结

- @Request 是整个请求头，没必要使用这种方式，应该按需获取，比如 header，那么就用 @Header
  - GET-动态参数：req.params
  - GET-searchParams：req.query
  - POST：req.body
- @Param() GET 请求 - 获取 pathname 上的动态参数对象，@Param('keyname')，获取某一个参数的值
  - @Param('key1') key1, @Param('key2') key2
- @Query() GET 请求 - 获取 searchParams 的参数对象，@Query('keyname')，获取某一个参数的值
  - @Query('key1') key1, @Query('key2') key2
- @Body() POST 请求 - 获取 body 的参数对象，@Body('keyname')，获取某一个参数的值
  - @Body('key1') key1，@Body('key2') key2

## 获取 Header

```ts
@Get(':id')
findOne(@Param('id') id: string, @Headers() headers) {
  console.log(id, headers.cookie);
  return 'hello';
}
```

## 控制返回码

@HttpCode

```ts
@Get(':id')
@HttpCode(500)
findOne(@Param('id') id: string, @Headers() headers) {
  console.log(id, headers.cookie);
  return 'hello';
}
```

## 其它控制

### 重定向

`@Redirect(url: string, statusCode?: number)`

```ts
@Get(':id')
@Redirect('/newUser/:id', 302) // 301 永久重定向
redirectToItem(@Param('id') id: string) {
  // 这个方法主体是空的，因为重定向不需要任何逻辑
  return { url: `/newUser/${id}` };
}

@Get('docs')
@Redirect('https://docs.nestjs.com', 302)
getDocs(@Query('version') version) {
  if (version && version === '2') {
    return { url: 'https://docs.nestjs.com/v5/' };
  }
}
```

### 基于 Fastify

# Provider

NestJs 中的服务既可以是 service 也可以是 provider，他们都是通过 controller.constructor 注入依赖关系，
通过 @Injectable() 装饰器注解的类，相当于 MVC 中的 Model 层（处理业务逻辑、操作数据库）

View --> Controller --> Model

Providers 是 Nest 的一个基本概念。许多基本的 Nest 类可能被视为 provider - service, repository, factory, helper 等等。 他们都可以通过 constructor 注入依赖关系。 这意味着对象可以彼此创建各种关系，并且“连接”对象实例的功能在很大程度上可以委托给 Nest 运行时系统。 Provider 只是一个用 @Injectable() 装饰器注释的类

## 简写方式

module 引入 service 在 providers 注入

```ts
@Module({
    controllers: [UserController],
    providers: [UserService],
})
export class UserModule {}
```

不用我们自己实例化，在 Controller 就可以使用注入好的 service 了，

```ts
import { UserService } from './user.service';
@Controller('user')
export class UserController {
    constructor(private readonly userService: UserService) {}
}
```

同时，可以使用其它的 service，在 contructor 注入就可以了

```ts
import { XxxService } from '../xxx//xxxService';
@Controller('user')
export class UserController {
    constructor(private readonly userService: UserService, private readonly xxxService: XxxService) {}
}
```

## 自定义方式（不推荐使用）

1. module 中定义名称
2. controller 中还要 @Inject('名称')

```ts
// module.ts 中
@Module({
    controllers: [UserController],
    // providers: [UserService],
    providers: [
        {
            provide: 'Xfz', // 自定义名字
            useClass: UserService,
        },
    ],
})
export class UserModule {}
```

```ts
@Controller('user')
export class UserController {
    constructor(@Inject('Xfz') private readonly userService: UserService) {}

    @Get()
    getUser(): string {
        return this.userService.findAll();
    }
}
```

## 自定义注入值

在 module 中使用 useValue

```ts
@Module({
    controllers: [UserController],
    // providers: [
    //   UserService,
    //   {
    //     provide: 'Test',
    //     useValue: ['NextJs', 'NestJs'],
    //   },
    // ],
    providers: [
        {
            provide: 'Xfz', // 自定义名字
            useClass: UserService,
        },
        {
            provide: 'Test',
            useValue: ['NextJs', 'NestJs'], // 注入值
        },
    ],
})
export class UserModule {}
```

在 controller 里面 @Inject('Test')

```ts
@Controller('user')
export class UserController {
    constructor(
        // private readonly userService: UserService,
        @Inject('Xfz') private readonly userService: UserService,
        @Inject('Test') private readonly list: string[]
    ) {}

    @Get()
    getUser(): string {
        console.log(this.list);
        return this.userService.findAll();
    }
}
```

## 工厂模式

如果服务 之间有相互的依赖 或者逻辑处理 可以使用 useFactory

```ts
@Module({
  controllers: [UserController],
  providers: [{
    provide: "Xfz",
    useClass: UserService
  }, {
    provide: "Test",
    useValue: ['NextJs', 'NestJs']
  },
    UserService2,
  {
    provide: 'Ha',
    useFactory () {
      return xxxx
    }
  }, {
    provide: "Ft",
    inject: [UserService2],
    useFactory(UserService2: UserService2) {
      return ...
    }
  }]
})
```

最后，在 Controller 里 @Inject

## 异步模式

useFactory 返回一个 promise 或者其他异步操作

```ts
@Module({
  controllers: [UserController],
  providers: [
    UserService, {
      provide: "sync",
      async useFactory() {
        return await new Promise((r) => {
          setTimeout(() => {
            r('sync')
          }, 3000)
        })
      }
    }
  ]
})
```

# Module

所有的模块，必须先要在 AppModule 上 imports，进行注册

![](./imgs/module.png)





## 共享模块

需要 exports, 例如 Member 的 Service 想暴露给 其他模块使用就可以使用 exports 导出该服务

```ts
@Module({
    controllers: [MemberController],
    providers: [MemberService],
    exports: [MemberService], // here
})
export class MemberModule {}
```

其它模块使用时，要先在 module 里面 imports 共享模块

```ts
import { MemberModule } from '../member/member.module';
@Module({
    imports: [MemberModule],
    controllers: [UserController],
    providers: [UserService],
})
export class UserModule {}
```

在 Controller 里面，注入 service

```ts
import { MemberService } from '../member/member.service';

@Controller('user')
export class UserController {
    constructor(private readonly userService: UserService, private readonly memberService: MemberService) {}

    @Get()
    getUser(): string {
        return this.userService.findAll();
    }

    @Get('test')
    tb() {
        return this.memberService.findAll();
    }
}
```

## 全局模块

注册全局模块，@Global()，并 exports 其 service

```ts
@Global()
@Module({
    controllers: [ListController],
    providers: [ListService],
    exports: [ListService],
})
export class ListModule {}
```

给一个模块设置 @Global()，其它要使用的模块，无需再 imports，直接在 Controller 里面注入 service 使用即可

```ts
import { ListService } from '../list/list.service';

@Controller('user')
export class UserController {
    constructor(private readonly userService: UserService, private readonly listService: ListService) {}

    @Get()
    getUser(): string {
        return this.userService.findAll();
    }

    @Get('test2')
    kk() {
        return this.listService.findAll();
    }
}
```

### 全局模块应用

```ts
// config/config.module.ts
@Global()
@Module({
    providers: [
        {
            provide: 'config',
            useValue: { baseUrl: '/api' },
        },
    ],
    exports: [
        {
            provide: 'config',
            useValue: { baseUrl: '/api' },
        },
    ],
})
export class ConfigModule {}
```

在使用处的，不想 import，那就进行注入呗，想要支持@Inject，那么 provider 需要自定义方式才可，因为有 provide 标识符

```ts
@Controller('user')
export class UserController {
    constructor(
        private readonly userService: UserService,
        @Inject('Config') private readonly config: { baseUrl: string }
    ) {}

    @Get()
    getUser(): string {
        console.log(this.config.baseUrl); // api
        return this.userService.findAll();
    }
}
```

## 动态模块

动态模块主要就是为了给模块传递参数 可以给该模块添加一个静态方法，用来接受参数

```ts
@Global()
@Module({})
export class ConfigModule {
    static getRoot(opts: { path: string }): DynamicModule {
        return {
            module: ConfigModule,
            providers: [
                {
                    provide: 'Config',
                    useValue: { baseUrl: '/api' + opts.path },
                },
            ],
            exports: [
                {
                    provide: 'Config',
                    useValue: { baseUrl: '/api' + opts.path },
                },
            ],
        };
    }
}
```

在注册模块位置，传递参数

```ts
@Module({
    imports: [
        UserModule,
        ConfigModule.forRoot({
            path: '/xxx',
        }),
    ],
    controllers: [AppController], // 路由
    providers: [AppService], // 服务
})
export class AppModule {}
```

在使用处，@Inject('Config')，就可以使用了

```ts
@Controller('user')
export class UserController {
    constructor(
        private readonly userService: UserService,
        @Inject('Config') private readonly config: { baseUrl: string }
    ) {}

    @Get()
    getUser(): string {
        console.log(this.config.baseUrl); // /api/xxx
        return this.userService.findAll();
    }
}
```

# 中间件

中间件是在路由处理程序 之前 调用的函数。 中间件函数可以访问请求和响应对象

中间件可以是一个函数，也可以是一个带有 @Injectable()装饰的类

中间件函数可以执行以下任务:

执行任何代码。
对请求和响应对象进行更改。
结束请求-响应周期。
调用堆栈中的下一个中间件函数。
如果当前的中间件函数没有结束请求-响应周期, 它必须调用 next() 将控制传递给下一个中间件函数。否则, 请求将被挂起。

创建一个依赖注入中间件（nest g mi logger）
要求我们实现 use 函数 返回 req res next 参数 如果不调用 next 程序将被挂起

```ts
import { Injectable, NestMiddleware } from '@nestjs/common';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
    use(req: any, res: any, next: () => void) {
        // res.send('我被拦截了')
        next();
    }
}
```

在模块里面 实现 configure 返回一个消费者 consumer，通过 apply 注册中间件， 通过 forRoutes 指定 Controller 路由
表明，该路由会经过 middleware 处理

```ts
import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { Logger } from 'src/middleware';
@Module({
    controllers: [UserController],
    providers: [UserService],
    exports: [UserService],
})
export class UserModule implements NestModule {
    configure(consumer: MiddlewareConsumer) {
        consumer.apply(Logger).forRoutes('user'); // forRoutes('*') 匹配所有路由，
    }
}
```

也可以指定 拦截的方法 比如拦截 GET POST 等 forRoutes 使用对象配置

```ts
@Module({
    imports: [MemberModule],
    controllers: [UserController],
    providers: [UserService],
})
export class UserModule implements NestModule {
    configure(consumer: MiddlewareConsumer) {
        // consumer.apply(LoggerMiddleware).forRoutes('user'); 等同于下面这个
        // consumer.apply(LoggerMiddleware).forRoutes(UserController);

        // 表示 /user POST 请求会执行中间件
        consumer.apply(LoggerMiddleware).forRoutes({
            path: 'user',
            method: RequestMethod.POST,
        });
    }
}
```

## 多个中间件

```ts
consumer.apply(mid1).forRoutes('*').apply(mid2).forRoutes('user');

consumer.apply(mid1, mid2).forRoutes(
    {
        path: 'user',
        method: RequestMethod.POST,
    },
    {
        path: 'news',
        method: RequestMethod.ALL,
    }
);
```

## 全局中间件（必须是函数式中间件）

场景：白名单拦截、鉴权等

在 main.ts 中注册

注意：全局中间件只能使用函数模式

```ts
const globalMiddleware = (req: Request, res: Response, next: NextFunction) => {};

app.use(globalMiddleware);
```

## 第三方中间件

### cors 跨域处理

`yarn add cors` and `yarn add -D @types/cors`

```ts
import * as cors from 'cors';

app.use(cors());
```

# Rxjs

RxJs 使用的是观察者模式，用来编写异步队列和事件处理

- Observable 可观察的物件
- Subscription 监听 Observable
- Operators 纯函数可以处理管道的数据 如 map filter concat reduce 等

```ts
import { Observable } from 'rxjs';

//类似于迭代器 next 发出通知  complete通知完成
const observable = new Observable(subscriber => {
    subscriber.next(1);
    subscriber.next(2);
    subscriber.next(3);

    setTimeout(() => {
        subscriber.next(4);
        subscriber.complete();
    }, 1000);
});

// 坚挺 observable 发来的消息
observable.subscribe({
    next: value => {
        console.log(value);
    },
});
```

```ts
import { Observable, interval, take } from 'rxjs';
import { map, filter, reduce, find, findIndex } from 'rxjs/operators';

const subs = interval(500)
    .pipe(
        map(v => ({ num: v })),
        filter(v => v.num % 2 == 0)
    )
    .subscribe(e => {
        console.log(e);
        if (e.num < 5) {
            subs.unsubscribe();
        }
    });

结果： { num: 0 }，{ num: 2 }，{ num: 4 }
```

处理事件

```ts
import { Observable, interval, take, of, retry, fromEvent } from 'rxjs';
import { map, filter, reduce, find, findIndex } from 'rxjs/operators';

const dom = fromEvent(document, 'click').pipe(map(e => e.target));
dom.subscribe(e => {});
```

# 拦截器

- 在函数执行之前/之后绑定额外的逻辑
- 转换从函数返回的结果
- 转换从函数抛出的异常
- 扩展基本函数行为
- 根据所选条件完全重写函数 (例如, 缓存目的)

## 响应拦截器

例如：我们在 controller 里面的逻辑，只返回了 data 数据部分，并不是标准的输出响应，因此我们可以在输出结果给浏览器之前，
拦截一下，丰富一下输出结果

1. 定义响应拦截器

```ts
// common/response.ts
import { Injectable, NestInterceptor, CallHandler, ExecutionContext } from '@nestjs/common';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';

interface Data<T> {
    data: T;
}

@Injectable()
export class Response<T> implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler<T>): Observable<Data<T>> {
        return next.handle().pipe(
            map(data => ({
                data,
                status: 200,
                success: true,
                message: 'success',
            }))
        );
    }
}
```

2. 全局注册，挂载到 app 上

```ts
app.useGlobalInterceptors(new Response());
```

## 异常拦截器

1. 定义拦截器

```ts
import { ExceptionFilter, Catch, ArgumentsHost, HttpException } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch(HttpException)
export class Exception implements ExceptionFilter {
    catch(exception: HttpException, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const request = ctx.getRequest<Request>();
        const response = ctx.getResponse<Response>();
        const status = exception.getStatus();

        response.status(status).json({
            data: exception.message,
            time: new Date().getTime(),
            success: false,
            path: request.url,
            status,
        });
    }
}
```

2. 全局注册，挂载到 app 上

```ts
app.useGlobalFilters(new HttpFilter());
```

# 管道

用 @Injectable() 装饰器注释的类，它实现了 PipeTransform 接口

- 转换：将输入数据转成我们需要的数据，在 arguments 上运行
- 验证：输入验证，抛出异常，DTO

## 管道转换

### 内置管道

NestJs 提供了八种内置转换 API

- ValidationPipe
- ParseIntPipe
- ParseFloatPipe
- ParseBoolPipe
- ParseArrayPipe
- ParseUUIDPipe
- ParseEnumPipe
- ParseFilePipe
- DefaultValuePipe

案例 1: 接受的动态参数希望是一个 number 类型，但实际获取到的是 string 类型

```ts
import {
  // ...
  ParseIntPipe
} from '@nestjs/common';

@Get(':id')
findOne(@Param('id', ParseIntPipe) id: number) {
  console.log(typeof id);
  return this.userService.findOne(id);
}
```

案例 2：验证 UUID

1. `yarn add uuid` and `yarn add -D @types/uuid`

2. 生成一个 uuid

```ts
console.log(uuid.v4());

@Get(':id')
findOne(@Param('id', ParseUUIDPipe) id: string) {
  console.log(typeof id);
  return this.userService.findOne(parseInt(id));
}
```



### 自定义管道

`nest g pi 名称`，生成管道文件

```ts
import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class PipeTransformPipe implements PipeTransform {
  transform(value: any, metadata: ArgumentMetadata) {
    console.log(value, metadata);
    // value 就是输入数据，在这里可以修改value，并将结果返回给路由处理
    
    // 这里可以修改输入
    // value.id = 666;
    return value;
  }
}
```

`value` 参数是当前处理的方法参数（在被路由处理方法接收之前），`metadata` 是当前处理的方法参数的元数据。元数据对象具有以下属性

```ts
export interface ArgumentMetadata {
  type: 'body' | 'query' | 'param' | 'custom'; // 指示参数是主体 @Body()、查询 @Query()、参数 @Param()
  metatype?: Type<unknown>;
  data?: string; // 传递给装饰器的字符串，例如 @Body('id')。如果将装饰器括号留空，则为 undefined。
}
```



案例1 ：通过 ID 从数据库中选择现有的用户

实现一个 UserByIdPipe 管道

```ts
@Get(':id')
findOne(@Param('id', UserByIdPipe) userEntity: UserEntity) {
  return userEntity;
}
```

### 提供默认值

`Parse*` 管道需要定义参数值。他们在收到 `null` 或 `undefined` 值时抛出异常。为了允许端点处理丢失的查询字符串参数值

```ts
@Get()
async findAll(
  @Query('activeOnly', new DefaultValuePipe(false), ParseBoolPipe) activeOnly: boolean,
  @Query('page', new DefaultValuePipe(0), ParseIntPipe) page: number,
) {
  return this.catsService.findAll({ activeOnly, page });
}
```



## 管道验证（DTO）

对请求输入数据进行校验





### 全局管道验证（建议使用）

1. 创建 xxx.dto.ts，定义校验规则，以 login 为例

```ts
import { IsNotEmpty, IsString, Length } from 'class-validator';

export class CreateLoginDto {
    @IsNotEmpty() //验证是否为空
    @IsString() //是否为字符串
    username: string;

    @IsNotEmpty()
    @IsString()
    @Length(5, 10, {
        message: 'At least 5 charactors lenght, but not over 10',
    }) // 长度为 5-10
    password: string;
}
```

2. 挂载在 controller 上

```ts
@Post()
create(@Body() createLoginDto: CreateLoginDto) {
  return this.loginService.create(createLoginDto);
}
```

3. 注册全局管道，挂到 app 上

```ts
import { ValidationPipe } from '@nestjs/common';
app.useGlobalPipes(new ValidationPipe());
```

### 自定义管道验证

1. 同上面的 1
2. 在要处理的业务文件夹内，创建管道文件，`nest g pi 文件夹名`
3. 其实没必要自己实现，除非包含及特殊的业务逻辑

```ts
cd src/login & nest g pi login

生成 src/login/login/login.pipe.ts
```

3. 实现 login pipe

```ts
import { ArgumentMetadata, HttpException, HttpStatus, Injectable, PipeTransform } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

@Injectable()
export class LoginPipe implements PipeTransform {
    async transform(value: any, metadata: ArgumentMetadata) {
        // value：请求数据
        // 将 value 的值，反射到 CreateLoginDto 这个类上，并初始化 CreateLoginDto 一个实例
        const DTO = plainToInstance(metadata.metatype, value); // CreateLoginDto { username: 'xxx', password: 'xxxx' }
        const errors = await validate(DTO);
        if (errors.length) {
            // throw new HttpException(errors, HttpStatus.BAD_REQUEST);
            throw new BadRequestException('Validation failed');
        }
        return value;
    }
}
```

4. 注入到 controller 上

```ts
import { LoginPipe } from './login/login.pipe';
@Post()
create(@Body(LoginPipe) createLoginDto: CreateLoginDto) {
  return this.loginService.create(createLoginDto);
}
```

# 爬虫

cheerio: 是 jquery 核心功能的一个快速灵活而又简洁的实现，主要是为了用在服务器端需要对 DOM 进行操作的地方，让你在服务器端和 html 建立联系

# Guard 守卫

它可以根据运行时出现的某些条件（例如权限，角色，访问控制列表等）来确定给定的请求是否由路由处理程序处理。这通常称为授权。
在传统的 Express 应用程序中，通常由中间件处理授权(以及认证)。中间件是身份验证的良好选择，因为诸如 token 验证或添加属性到 request 对象上与特定路由(及其元数据)没有强关联

注意：守卫在每个中间件之后执行，但在任何拦截器或管道之前执行

`nest g gu [name]`

创建一个角色守卫，实现 canActivate，返回 true，则可 next，否则 403

```ts
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class RoleGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
        console.log('access guard...');
        return true;
    }
}
```

## Controller 守卫

`@UseGuards(守卫)`, 该路由下的所有访问，都经过守卫

```ts
import { RoleGuard } from './role/role.guard';
@Controller('guard')
@UseGuards(RoleGuard)
export class GuardController {
    constructor(private readonly guardService: GuardService) {}
}
```

### 局部路由守卫

```ts
@Get()
@UseGuards(RoleGuard)
findAll() {}
```

## 全局守卫

系统内所有路由都经过守卫

```ts
app.useGlobalGuards(new RoleGuard());
```

## 处理守卫

`@SetMetadata(key: string, 自定义权限: any)`

1. 在 controller 上，SetMetadata('role', ['admin'])，表示只有 admin 权限才可访问，否则 403

```ts
@Controller('guard')
export class GuardController {
    // ...
    @Get()
    @UseGuards(RoleGuard)
    @SetMetadata('role', ['admin'])
    findAll() {
        return this.guardService.findAll();
    }
}
```

2. 处理守卫

```ts
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Observable } from 'rxjs';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

@Injectable()
export class RoleGuard implements CanActivate {
    // 注入 Reflector
    constructor(private Reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
        // 获取 metadata, 从 @SetMetadata('role', ['admin'])
        const admin = this.Reflector.get<string[]>('role', context.getHandler()); // ['admin']

        const request = context.switchToHttp().getRequest<Request>();

        if (admin.includes(request.query.role as string)) {
            return true;
        }

        return false;
    }
}
```

# 自定义装饰器

## 方法装饰器

1. `nest g d [name]` 生成装饰器

```ts
import { SetMetadata } from '@nestjs/common';

export const Role = (...args: string[]) => {
    return SetMetadata('role', args);
};
```

2. 使用，我们替换 `@SetMetadata('role', ['admin'])`

```ts
@Get()
@UseGuards(RoleGuard)
// @SetMetadata('role', ['admin'])
@Role('admin')
findAll() {
  return this.guardService.findAll();
}
```

## 函数参数装饰器

createParamDecorator((data: any, ctx: ExecutionContext) => {})

案例：自定义参数装饰器返回一个 url

```ts
@Get()
findAll(@ReqUrl('123') url) {
  console.log(url);
  return this.guardService.findAll();
}
```

```ts
export const ReqUrl = createParamDecorator((data: string, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest<Request>();
    console.log(data); // 123
    return req.url;
});
```

## 将多个装饰器组合

applyDecorators(d1, d2, ...)

# Swagger 接口文档

1. `yarn add @nestjs/swagger swagger-ui-express`
2. 在 app 上，注册 swagger

```ts
//
const options = new DocumentBuilder()
    .setTitle('Interface Document')
    .setDescription('Description: xxx')
    .setVersion('1')
    .build();
const document = SwaggerModule.createDocument(app, options);
SwaggerModule.setup('/api-docs', app, document); // 设置路由
```

访问 http://localhost:3000/api-docs，既可以看到

这时，接口文档有些粗糙、混乱，可以给接口增添分组

3. 优化接口显示
- ApiTags 添加分组

```ts
@Controller('user')
@ApiTags('用户接口')
// @UseGuards(RoleGuard)
export class UserController {}
```

- ApiOperation 接口描述

```ts
@Get()
@UseGuards(RoleGuard)
@SetMetadata('role', ['admin'])
@ApiOperation({summary:"测试admin", description:"请求该接口需要amdin权限"})
findAll(@ReqUrl('123') url) {
  console.log(url); // /guard?role=admin
  return this.guardService.findAll();
}
```

- ApiParam 动态参数描述

```ts
@ApiParam({name:"id",description:"用户id",required:true})
```

- ApiQuery 修饰 get

```ts
@ApiQuery({name:"xxxx",description:"bbb"})
```

- ApiProperty 定义 Post
  结合 DTO 做

```ts

```

- ApiResponse 自定义返回信息

```ts
@ApiResponse({status:状态码,description:"自定义返回信息"})
```

- ApiBearerAuth jwt token
  main.ts 增加 addBearerAuth()

```ts
const options = new DocumentBuilder().addBearerAuth().setTittle('xxxx')...
```

# 连接数据库

## Mysql

https://www.bilibili.com/read/cv18753383/?spm_id_from=333.999.0.0

### 本地安装

- https://www.mysql.com
  - DOWNLOADS --> MySQL Community (GPL) Downloads » --> MySQL Community Server --> 终端输入 `uname -a` 查看 mac 配置 --> 根据配置下载相应
  - 

### 选择 ORM 框架

- prisma、typeOrm
  `yarn add @nestjs/typeorm typeorm mysql2`

- 可视化数据库客户端（VSCoide - Database Client）

### app 上注册

```ts
import {TypeOrmModule} from '@nestjs/typeorm';
@module({
  imports: [
    // ...
    TypeOrmModule.forRoot({
      type: "mysql", //数据库类型
      username: "root", //账号
      password: "123456", //密码
      host: "localhost", //host
      port: 3306, //
      database: "xxxx", //库名
      // entities: [__dirname + '/**/*.entity{.ts,.js}'], //实体文件
      synchronize:true, //synchronize字段代表是否自动将实体类同步到数据库
      retryDelay:500, //重试连接数据库间隔
      retryAttempts:10,//重试连接数据库的次数
      autoLoadEntities:true, //如果为true,将自动加载实体 forFeature()方法注册的每个实体都将自动添加到配置对象的实体数组中
    }),
  ]
})
```

### 定义实体

```ts
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class Guard {
    //自增列
    @PrimaryGeneratedColumn()
    id: number;
    //普通列
    @Column()
    name: string;
}
```

### 关联实体

某业务 module 中，`TypeOrmModule.forFeature([Guard])`

```ts
@module({
  imports: [TypeOrmModule.forFeature([xxxEntities])]
  contoller: [xxxController],
  provider: [xxxService]
})
```

接下来会，在数据库中，自动创建关联实体的表

# 实体

实体是一个映射到数据库表的类。 你可以通过定义一个新类来创建一个实体，并用@Entity()来标记

以 mysql 为例

```ts
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class Test {
    @PrimaryGeneratedColumn() // 自动递增的主键
    id: number;

    @PrimaryGeneratedColumn('uuid') // 自动递增uuid;
    id: number;

    @Generated('uuid') // 自动生成列
    uuid: string;

    @Column({ type: 'varchar', length: 200 })
    password: string;

    @Column({ type: 'int' })
    age: number;

    @CreateDateColumn({ type: 'timestamp' })
    create_time: Date;

    @Column({
        type: 'enum',
        enum: ['1', '2', '3', '4'],
        default: '1',
    }) // 枚举列
    xx: string;

    @Column('simple-array') // 将原始数组值存储在单个字符串列中。 所有值都以逗号分隔
    names: string[];

    @Column('simple-json') // 存储任何可以通过 JSON.stringify 存储在数据库中的值
    profile: { name: string; nickname: string };
}
```

- 列选项

```ts
@Column({
    type:"varchar",
    name:"ip", //数据库表中的列名
    nullable:true, //在数据库中使列NULL或NOT NULL。 默认情况下，列是nullable：false
    comment:"注释",
    select:true,  //定义在进行查询时是否默认隐藏此列。 设置为false时，列数据不会显示标准查询。 默认情况下，列是select：true
    default:"xxxx", //加数据库级列的DEFAULT值
    primary:false, //将列标记为主要列。 使用方式和@ PrimaryColumn相同。
    update:true, //指示"save"操作是否更新列值。如果为false，则只能在第一次插入对象时编写该值。 默认值为"true"
    collation:"", //定义列排序规则。
    transformer: { from(value: DatabaseType): EntityType, to(value: EntityType) // 用于将任意类型EntityType的属性编组为数据库支持的类型DatabaseType
})
ip:string
```

# CURD

- 实体类

```ts
// uesr.entity.ts
@Entity()
export class User {
    @PrimaryGenerateColumn()
    id: number;
    @Column({ type: 'varchar', length: 50 })
    name: string;
    @Column({ type: 'text' })
    desc: string;
}
```

- DTO

```ts
// user.dto.ts
export class CreateUserDto {
    id: number;

    @IsNotEmpty()
    @IsString()
    name: string;

    @Length(0, 50)
    desc: string;
}
```

- Module：TypeOrmModule 关联实体类

```ts
// user.module.ts
import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
@Module({
    imports: [TypeOrmModule.forFeature([User])],
    controllers: [UserController],
    providers: [UserService],
})
export class UserModule {}
```

- Controller: 关联实体类，调用 service

```ts
import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('user')
export class UserController {
    constructor(private readonly userService: UserService) {}

    @Post()
    create(@Body() createUserDto: CreateUserDto) {
        return this.userService.create(createUserDto);
    }

    @Get()
    findAll(@Query() query: { keyWord: string; page: number; pageSize: number }) {
        return this.userService.findAll(query);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
        return this.userService.update(+id, updateUserDto);
    }

    @Delete(':id')
    remove(@Param('id') id: string) {
        return this.userService.remove(+id);
    }
}
```

- Service
1. 引入 InjectRepository typeOrm 依赖注入 接受一个实体
2. 引入类型 Repository 接受实体泛型
3. like 用于模糊查询

```ts
import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Repository, Like } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UserService {
    constructor(@InjectRepository(User) private readonly user: Repository<User>) {}
    create(createUserDto: CreateUserDto) {
        const data = new User();
        data.name = createUserDto.name;
        data.desc = createUserDto.desc;
        return this.user.save(data);
    }

    async findAll(query: { keyWord: string; page: number; pageSize: number }) {
        const data = await this.user.find({
            where: {
                name: Like(`%${query.keyWord}%`),
            },
            order: {
                id: 'DESC',
            },
            skip: (query.page - 1) * query.pageSize, // 分页，mysql 从0开始
            take: query.pageSize, // 展示的数量
        });
        const total = await this.user.count({
            where: {
                name: Like(`%${query.keyWord}%`),
            },
        });
        return {
            data,
            total,
        };
    }

    update(id: number, updateUserDto: UpdateUserDto) {
        return this.user.update(id, updateUserDto);
    }

    remove(id: number) {
        return this.user.delete(id);
    }
}
```

## 多表联合查询

1. 新增一个实体类 Tags

```ts
import {
    Column,
    Entity,
    PrimaryGeneratedColumn,
    BeforeInsert,
    CreateDateColumn,
    Generated,
    OneToOne,
    JoinColumn,
    ManyToOne,
} from 'typeorm';
import { User } from './user.entity';
@Entity()
export class Tags {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    tags: string;

    // @ManyToOne(() => 关联那个表, 双向关系)
    @ManyToOne(() => User, user => user.tags) // 多个tags指向一个用户
    @JoinColumn()
    user: User;
}
```

2. Module 中 TypeOrmModule 关联 Tags 实体类

```ts
import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Tags } from './entities/tags.entity';

@Module({
    imports: [TypeOrmModule.forFeature([User, Tags])],
    controllers: [UserController],
    providers: [UserService],
})
export class UserModule {}
```

3. user 表关联 tags 表

```ts
import {Tags} from './tags.entity'

@OneToMany(() => Tags, (tags) => tags.user) // 一个用户，可以有多个tag
tags: Tags[]
```

4. controller

```ts
@Post('/add/tags')
addTags (@Body() params:{tags:string[], userId:number}) {
  return this.userService.addTags(params)
}
```

5. service

```ts
import { Tags } from './entities/tags.entity';
@Injectable()
export class UserService {
    constructor(
        @InjectRepository(User) private readonly user: Repository<User>,
        @InjectRepository(Tags) private readonly tag: Repository<Tags>
    ) {}

    //通过前端传入的userId 查到当前id 的用户信息，然后拿到前端传入的tags [tag1,tag2,tag3]
    // 进行遍历 给tag实例进行赋值 然后调用保存方法添加tag 添加完之后 通过 tagList 保存该tag类
    // 最后把tagList 赋给 user类的tags属性 然后重新调用save 进行更新

    async addTags(params: { tags: string[]; userId: number }) {
        const userInfo = await this.user.findOne({ where: { id: params.userId } });
        const tagList: Tags[] = [];
        for (let i = 0; i < params.tags.length; i++) {
            let T = new Tags();
            T.tags = params.tags[i];
            await this.tag.save(T);
            tagList.push(T);
        }
        userInfo.tags = tagList;
        console.log(userInfo, 1);
        return this.user.save(userInfo);
    }

    async create(createUserDto: CreateUserDto) {
        const data = new User();
        // const ex = new example()
        data.name = createUserDto.name;
        data.desc = createUserDto.desc;
        // await this.example.save(ex)
        return this.user.save(data);
    }

    async findAll(query: { keyWord: string; page: number; pageSize: number }) {
        const data = await this.user.find({
            //查询的时候如果需要联合查询需要增加 relations
            relations: ['tags'],
            where: {
                name: Like(`%${query.keyWord}%`),
            },
            order: {
                id: 'DESC',
            },
            skip: (query.page - 1) * query.pageSize,
            take: query.pageSize,
        });
        const total = await this.user.count({
            where: {
                name: Like(`%${query.keyWord}%`),
            },
        });
        return {
            data,
            total,
        };
    }
}
```

# 数据库事务（ACID）

- 原子性 （Atomicity）
  - 事务必须是一个原子的操作序列单元。事务中包含的各项操作在一次执行过程中，只允许出现两种状态之一，要么都成功，要么都失败
  - 任何一项操作都会导致整个事务的失败，同时其它已经被执行的操作都将被撤销并回滚，只有所有的操作全部成功，整个事务才算是成功完成
- 一致性（Consistency）
  - 事务的执行不能破坏数据库数据的完整性和一致性，一个事务在执行之前和执行之后，数据库都必须处以一致性状态
- 隔离性（Isolation）
  - 在并发环境中，并发的事务是互相隔离的，一个事务的执行不能被其它事务干扰
  - 不同的事务并发操作相同的数据时，每个事务都有各自完整的数据空间
- 持久性（Duration）
  - 事务一旦提交后，数据库中的数据必须被永久的保存下来。即使服务器系统崩溃或服务器宕机等故障。只要数据库重新启动，那么一定能够将其恢复到事务成功结束后的状态

例如 A 要给 B 转账 三百块 ，转账需要两步首先 A-300，第二步 B+300，只要任何一个步骤失败了都算失败，如果第一步成功了，第二步失败了，那 A 不就亏损三百块了么。因此必须使用事务

1. DTO

```ts
export class CreateMangerDto {
    name: string;
    money: number;
}

export class transferMoneyDto {
    fromId: number; //发起人
    toId: number; //接收人
    money: number; //转账的钱
}
```

2. entities

```ts
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
@Entity()
export class Manger {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string;

    @Column()
    money: number;
}
```

3. manger.controller

```ts
import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { MangerService } from './manger.service';
import { CreateMangerDto, transferMoneyDto } from './dto/create-manger.dto';
import { UpdateMangerDto } from './dto/update-manger.dto';

@Controller('manger')
export class MangerController {
    constructor(private readonly mangerService: MangerService) {}
    //创建人API
    @Post()
    create(@Body() createMangerDto: CreateMangerDto) {
        return this.mangerService.create(createMangerDto);
    }

    //转账API
    @Post('/transferMoney')
    transferMoney(@Body() transferMoneyDto: transferMoneyDto) {
        return this.mangerService.transferMoney(transferMoneyDto);
    }
}
```

4. service

```ts
import { Injectable } from '@nestjs/common';
import { CreateMangerDto, transferMoneyDto } from './dto/create-manger.dto';
import { UpdateMangerDto } from './dto/update-manger.dto';
import { Manger } from './entities/manger.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class MangerService {
    constructor(@InjectRepository(Manger) private readonly money: Repository<Manger>) {}
    create(createMangerDto: CreateMangerDto) {
        return this.money.save(createMangerDto);
    }

    async transferMoney(transferMoneyDto: transferMoneyDto) {
        //return this.manger.save(transferMoneyDto);
        try {
            //typeOrm 事务 transaction
            return await this.money.manager.transaction(async manager => {
                const from = await this.money.findOne({ where: { id: transferMoneyDto.fromId } });
                const to = await this.money.findOne({ where: { id: transferMoneyDto.toId } });
                console.log(from.money >= transferMoneyDto.money);
                if (from.money >= transferMoneyDto.money) {
                    manager.save(Manger, { id: transferMoneyDto.fromId, money: from.money - transferMoneyDto.money });
                    manager.save(Manger, { id: transferMoneyDto.toId, money: to.money + transferMoneyDto.money });
                    return {
                        message: '转账成功',
                    };
                } else {
                    return {
                        message: '转账失败 余额不足',
                    };
                }
            });
        } catch (e) {
            return {
                message: e,
            };
        }
    }
}
```

# 模版引擎和配置静态资源

静态资源放置在 `跟目录 public` 中
页面目录放置在 `跟目录 views` 中

## 在 app 上配置目录、模版引擎

配置静态资源: `app.useStaticAssets()`
配置页面目录：`app.setBaseViewsDir()`
配置模版引擎：`app.setViewEngine();`

```ts
// app.useStaticAssets(join(__dirname, '..', 'public')); // 根目录下 public，访问 /1.png
app.useStaticAssets(join(__dirname, '..', 'public'), {
    prefix: '/static'， // 设置虚拟目录， 访问 /static/1.png
}); // 根目录下 public，访问 /1.png
app.setBaseViewsDir(join(__dirname, '..', 'views')); // 根目录下 views
app.setViewEngine('ejs'); // 这里使用 ejs 模版引擎
```

## 创建模版

views/index.ejs

```html
<!DOCTYPE html>
<html>
    <head>
        <meta charset="utf-8" />
        <title>App</title>
    </head>
    <body>
        <h1>我是模版引擎</h1>
        <p><%=message%></p>
    </body>
</html>
```

## 渲染页面

```ts
@Controller()
export class AppController {
    @Get()
    @Render('index') // views 目录下的 index.ejs 文件
    root() {
        return { message: 'Hello world!' };
    }
}
```

## 动态渲染页面

业务中，必须动态地决定要渲染哪个模板，使用 @Res()，并在路由处理程序中提供视图名称，而不是在装饰器中 @Render() 提供视图名称

```ts
// 动态渲染哪个模版
@Get()
root(@Res() res: Response, @Query('version') v: string) {
  return res.render(
    this.appService.getViewName(), // v === 'new' ? index or new/index
    { message: 'Hello world!' },
  );
}
```

# cookie

1. `yarn add cookie-parser` and `yarn add -D @types/cookie-parser`
2. 注册 cookie 中间件

```ts
import * as cookieParser from 'cookie-parser';
app.use(cookieParser());
```

3. 设置 cookie
   `res.cookie(key, value, opts)`

```ts
res.cookie('name': '123', { maxAge: 1000 * 80, httpOnly: true })

@Get()
findAll(@Response({ passthrough: true }) response: Response) {
  response.cookie('key', 'value')
}

// 如果使用 @Res，需要 passthrough 设置为 true
@Get()
findAll(@Res({ passthrough: true }) response: Response) {
  response.cookie('key', 'value')
}
```

4. 读取 cookie

```ts
@Get()
findAll(@Req() request: Request) {
  console.log(request.cookies);
    console.log(request.cookies['cookieKey'])
  // or console.log(request.signedCookies);
}
```

## Cookie 加密

1. 注册 cookie 中间件时，需要传参
- `app.use(cookieParse(密钥字符串))`
2. 设置 cookie 时，配置 signed 属性为 true
- `res.cookie('username', 'xfz', { maxAge: 1000 * 90, httpOnly: true, signed: true });`
3. 获取 cookie 时，使用 `req.cookies 无效`，需要使用 `req.signedCookies`

## 自定义获取 cookie 装饰器

```ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const Cookies = createParamDecorator((data: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return data ? request.cookies?.[data] : request.cookies;
});

@Get()
findAll(@Cookies('name') name: string) {}
```

# Session

1. `yarn add express-session` and `yarn add -D @types/express-session`

2. 注册 session 中间件

```ts
import * as session from 'express-session';

app.use(
    session({
        secret: 'xfz123', // 签名，加盐，可以自己生成一个 `openssl rand -base64 32`
        name: 'xfz.sid', // cookie名称，默认 connect.sld
        rolling: true, // 每次请求时，强行设置cookie，将重置cookie过期时间，默认 false
        cookie: {
            httpOnly: true,
            maxAge: 1000 * 60, // 1分钟，这里是毫秒
        },
        // resave: false,
        // saveUninitialized: false,
    })
);
```

3. 设置和获取

```ts
// 设置
req.session.user = 'xfz';

// 读取
@Get('session')
getSession(@Session() session: Record<string, any>) {
  return session.user;
}
```

4. 删除

```ts
session.cookie.maxAge = 0;
```

# 文件上传

1. `yarn add -D @types/multer`

2. Form 表单需要配置设置 enctype="multipart/form-data"

## 上传/下载图片 - 静态目录

1. 用到两个包 multer、@nestjs/platform-express NestJs 自带了
   `yarn add multer` and `yarn add -D @types/multer`

2. 在 upload Module 使用 MulterModule.register 注册存放图片的目录，
- multer.diskStorage 设置存放目录
- multer.filename 给文件重新命名

```ts
import { MulterModule } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';

@Module({
    imports: [
        MulterModule.register({
            storage: diskStorage({
                destination: join(__dirname, '../images'), // 自动创建 dist/images 文件夹
                filename: (_, file, callback) => {
                    const { filename, originalname } = file;
                    // extname 读取文件后缀
                    const fileName = `${filename}_${new Date().getTime()}${extname(originalname)}`;
                    return callback(null, fileName);
                },
            }),
        }),
    ],
    controllers: [UploadController],
    providers: [UploadService],
})
export class UploadModule {}
```

3. 在 controller 中使用

使用 UseInterceptors 装饰器，FileInterceptor 是单个读取字段名称，FilesInterceptor 是多个文件，
使用 UploadedFile 装饰器接受 file 文件

```ts
import { Controller, Post, UseInterceptors, UploadedFile } from '@nestjs/common';
import { UploadService } from './upload.service';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('upload')
export class UploadController {
    constructor(private readonly uploadService: UploadService) {}

    @Post()
    @UseInterceptors(FileInterceptor('file')) //上传文件的字段名，如果叫 file，则 body: { file: ‘图片二进制’ }
    upload(@UploadedFile() file) {
        console.log(file);
        return true;
    }
}
```

图片上传到 dist 目录后，如何访问？
http://localhost:3000/xxxxxxx.png; 这么做有点不对哈，因此需要设置虚拟目录，对应 images

4. 生成静态目录访问上传之后的图片
   app.useStaticAssets(path, opts: { prefix: '虚拟前缀' })
   
   http://localhost:3000/虚拟前缀/xxxx.png

```ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    app.useStaticAssets(join(__dirname, 'images'), {
        prefix: '/test',
    }); // 访问图片：/test/xxx.jpg
    await app.listen(3000);
}
```

5. 下载图片
- 方式一：res.download(url) 直接下载

```ts
@Get('export/:filename')
export(@Param('filename') fileName: string, @Res() res: Response) {
  console.log(fileName);
  const url = join(__dirname, `../images/${fileName}`);
  res.download(url);
}
```

`window.open('http://localhost:3000/upload/export/xxxxx.png')`

- 方式二：stream 流下载

Server

```ts
import { zip } from 'compressing';

@Get('stream/:filename')
async down(@Param('filename') fileName: string, @Res() res: Response) {
  const url = join(__dirname, `../images/${fileName}`);
  const tarStream = new zip.Stream();
  await tarStream.addEntry(url);

  res.setHeader('Content-type', 'application/octet-stream');
  // res.setHeader('Content-Disposition', 'attachment; filename=xxx');

  tarStream.pipe(res);
}
```

Client

```ts
const useFetch = async (url: string) => {
    const res = await fetch(url).then(res => res.arrayBuffer());
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
        new Blob([res], {
            // type: 'image/png'
        })
    );
    a.download = 'fff.zip'; // 下载的压缩包名称，前端手动更改后端返回的包名称
    a.click();
};

const download = () => useFetch('http://localhost:3000/upload/stream');
```
