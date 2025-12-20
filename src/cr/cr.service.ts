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
    let recommendation = 'COMMENT';
    let markdownComment = summaryResult?.text || 'No summary available';

    try {
      const parsed = JSON.parse(summaryResult?.text || '{}');
      markdownComment = parsed.markdownComment || summaryResult?.text;

      const recMap: Record<string, string> = {
        approve: 'APPROVE',
        request_changes: 'REQUEST_CHANGES',
        comment: 'COMMENT',
      };
      recommendation = recMap[parsed.recommendation] || 'COMMENT';
    } catch {
      // Use defaults if parsing fails
    }

    // Post review to GitHub
    const url = `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/reviews`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `token ${this.githubToken}`,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        body: markdownComment,
        event: recommendation,
      }),
    });

    const data = (await response.json()) as any;
    return data.id;
  }
}
