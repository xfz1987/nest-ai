import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mastra } from './mastra';

export interface CodeReviewInput {
  owner: string;
  repo: string;
  prNumber: number;
}

export interface CodeReviewResult {
  success: boolean;
  reviewId?: number;
  error?: string;
}

@Injectable()
export class CrService {
  private readonly logger = new Logger(CrService.name);
  private githubToken: string;

  constructor(private configService: ConfigService) {
    // 确保环境变量已设置
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (!apiKey) {
      this.logger.warn(
        'OPENAI_API_KEY is not set in environment variables. Workflow may fail.',
      );
    } else {
      // 将环境变量设置到 process.env，供 Mastra workflow 使用
      process.env.OPENAI_API_KEY = apiKey;
    }

    this.githubToken = this.configService.get<string>('GITHUB_TOKEN') || '';
    if (!this.githubToken) {
      this.logger.warn(
        'GITHUB_TOKEN is not set in environment variables. GitHub integration will fail.',
      );
    }
  }

  async reviewPullRequest(input: CodeReviewInput): Promise<CodeReviewResult> {
    try {
      this.logger.log(
        `Starting code review for PR #${input.prNumber} in ${input.owner}/${input.repo}`,
      );

      // Step 1: Fetch PR data from GitHub
      const prData = await this.fetchPRData(input);

      // Step 2: Analyze with AI agents
      const { securityAnalysis, styleAnalysis } =
        await this.analyzeCode(prData);

      // Step 3: Generate summary and post review
      const reviewId = await this.postReview(
        input,
        securityAnalysis,
        styleAnalysis,
      );

      this.logger.log(`Code review completed for PR #${input.prNumber}`);

      return {
        success: true,
        reviewId,
      };
    } catch (error: any) {
      this.logger.error(
        `Failed to review PR #${input.prNumber}:`,
        error.stack || error,
      );

      return {
        success: false,
        error: error.message,
      };
    }
  }

  private async fetchPRData(input: CodeReviewInput) {
    const { owner, repo, prNumber } = input;

    // Fetch PR files
    const filesUrl = `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/files`;
    const filesResponse = await fetch(filesUrl, {
      headers: {
        Authorization: `token ${this.githubToken}`,
        Accept: 'application/vnd.github.v3+json',
      },
    });

    const changedFiles = (await filesResponse.json()) as any[];

    // Fetch PR details
    const prUrl = `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`;
    const prResponse = await fetch(prUrl, {
      headers: {
        Authorization: `token ${this.githubToken}`,
        Accept: 'application/vnd.github.v3+json',
      },
    });
    const prData = (await prResponse.json()) as any;
    const headSha = prData.head.sha;

    // Fetch file contents
    const files = await Promise.all(
      changedFiles.map(async (file: any) => {
        if (file.status === 'removed') {
          return {
            filename: file.filename,
            content: '',
            status: file.status,
          };
        }

        try {
          const contentUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${file.filename}?ref=${headSha}`;
          const contentResponse = await fetch(contentUrl, {
            headers: {
              Authorization: `token ${this.githubToken}`,
              Accept: 'application/vnd.github.v3+json',
            },
          });

          const contentData = (await contentResponse.json()) as any;
          const content = Buffer.from(contentData.content, 'base64').toString(
            'utf-8',
          );

          return {
            filename: file.filename,
            content,
            status: file.status,
          };
        } catch {
          return {
            filename: file.filename,
            content: file.patch || '',
            status: file.status,
          };
        }
      }),
    );

    const diff = changedFiles
      .map(
        (file: any) =>
          `diff --git a/${file.filename} b/${file.filename}\n${file.patch || ''}`,
      )
      .join('\n\n');

    return { diff, files };
  }

  private async analyzeCode(prData: { diff: string; files: any[] }) {
    const { diff, files } = prData;

    const filesContent = files
      .map((f) => `File: ${f.filename}\nStatus: ${f.status}\n\n${f.content}`)
      .join('\n\n---\n\n');

    // Security analysis
    const securityAgent = mastra.getAgent('Security Agent');
    const securityPrompt = `Review the following code changes for security vulnerabilities:

${filesContent}

Diff:
${diff}

Provide a thorough security analysis following your instructions.`;

    const securityResult = await securityAgent?.generate(securityPrompt);

    // Code style analysis
    const styleAgent = mastra.getAgent('Code Style Agent');
    const stylePrompt = `Review the following code changes for style and quality issues:

${filesContent}

Diff:
${diff}

Provide a thorough code style analysis following your instructions.`;

    const styleResult = await styleAgent?.generate(stylePrompt);

    return {
      securityAnalysis: securityResult?.text || 'No security analysis available',
      styleAnalysis: styleResult?.text || 'No style analysis available',
    };
  }

  private async postReview(
    input: CodeReviewInput,
    securityAnalysis: string,
    styleAnalysis: string,
  ): Promise<number | undefined> {
    const { owner, repo, prNumber } = input;

    // Generate summary
    const summaryAgent = mastra.getAgent('Summary Agent');
    const summaryPrompt = `Create a comprehensive code review summary based on the following analysis:

## Security Analysis
${securityAnalysis}

## Code Style Analysis
${styleAnalysis}

Generate a clear, actionable GitHub comment following your instructions.`;

    const summaryResult = await summaryAgent?.generate(summaryPrompt);

    // Parse summary
    let markdownComment = summaryResult?.text || 'No summary available';

    try {
      const parsed = JSON.parse(summaryResult?.text || '{}');
      markdownComment = parsed.markdownComment || summaryResult?.text;
    } catch {
      // Use defaults if parsing fails
    }

    // Always use COMMENT event to avoid "can't request changes on your own PR" error
    // GitHub doesn't allow REQUEST_CHANGES or APPROVE on your own PRs
    const recommendation = 'COMMENT';

    // Post review to GitHub
    const url = `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/reviews`;

    this.logger.log(`Posting review to ${url}`);
    this.logger.log(`Review event: ${recommendation}`);
    this.logger.log(
      `Review body length: ${markdownComment.length} characters`,
    );
    this.logger.log(`First 200 chars: ${markdownComment.substring(0, 200)}`);

    const reviewBody = {
      body: markdownComment,
      event: recommendation,
    };

    this.logger.log(
      `Request body: ${JSON.stringify(reviewBody).substring(0, 500)}`,
    );

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `token ${this.githubToken}`,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(reviewBody),
    });

    const data = (await response.json()) as any;

    if (!response.ok) {
      this.logger.error(
        `Failed to post review: ${response.status} ${response.statusText}`,
      );
      this.logger.error(`GitHub API response:`, JSON.stringify(data, null, 2));
      throw new Error(
        `Failed to post review: ${data.message || response.statusText}`,
      );
    }

    this.logger.log(`Review posted successfully with ID: ${data.id}`);
    return data.id;
  }
}
