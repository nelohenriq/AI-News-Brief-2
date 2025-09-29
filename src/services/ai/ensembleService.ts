import { NewsCluster, Summary, Provider } from '@/types';
import * as geminiService from './geminiService';
import * as ollamaService from './ollamaService';

export interface ModelConfig {
  provider: Provider;
  model: string;
  weight: number; // Weight for ensemble voting (0-1)
  timeout: number; // Timeout in milliseconds
  retries: number;
}

export interface EnsembleResult {
  summary: Summary;
  confidence: number;
  modelResults: Array<{
    model: string;
    summary: Summary;
    confidence: number;
    processingTime: number;
    error?: string;
  }>;
  ensembleMethod: 'weighted_average' | 'majority_vote' | 'consensus';
}

export interface QualityMetrics {
  coherence: number; // How well the summary flows logically
  coverage: number; // How much of the original content is covered
  conciseness: number; // How concise the summary is
  relevance: number; // How relevant the summary is to the topic
  factualAccuracy: number; // How factually accurate the summary appears
  overall: number; // Weighted average of all metrics
}

export class EnsembleService {
  private static readonly DEFAULT_MODELS: ModelConfig[] = [
    {
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      weight: 0.4,
      timeout: 30000,
      retries: 2,
    },
    {
      provider: 'ollama',
      model: 'llama2',
      weight: 0.3,
      timeout: 45000,
      retries: 1,
    },
    {
      provider: 'ollama',
      model: 'mistral',
      weight: 0.3,
      timeout: 45000,
      retries: 1,
    },
  ];

  private models: ModelConfig[];

  constructor(models: ModelConfig[] = EnsembleService.DEFAULT_MODELS) {
    this.models = models;
  }

  async generateEnsembleSummary(
    cluster: NewsCluster,
    method: 'weighted_average' | 'majority_vote' | 'consensus' = 'weighted_average'
  ): Promise<EnsembleResult> {
    const startTime = Date.now();

    // Generate summaries from all models in parallel
    const modelPromises = this.models.map(async (modelConfig) => {
      const modelStartTime = Date.now();

      try {
        let summary: Summary;

        if (modelConfig.provider === 'gemini') {
          const service = new (geminiService as any).GeminiService({
            apiKey: (globalThis as any).process?.env?.GEMINI_API_KEY || '',
            model: modelConfig.model,
            timeout: modelConfig.timeout,
            retries: modelConfig.retries,
          });
          const results = await Promise.race([
            service.summarizeNewsClusters([cluster]),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Timeout')), modelConfig.timeout)
            ),
          ]);
          summary = results[0];
        } else {
          const service = new (ollamaService as any).OllamaService({
            baseUrl: 'http://localhost:11434',
            model: modelConfig.model,
            timeout: modelConfig.timeout,
            retries: modelConfig.retries,
          });
          const results = await Promise.race([
            service.summarizeNewsClusters([cluster]),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Timeout')), modelConfig.timeout)
            ),
          ]);
          summary = results[0];
        }

        const processingTime = Date.now() - modelStartTime;
        const quality = await this.evaluateSummaryQuality(summary, cluster);

        return {
          model: `${modelConfig.provider}:${modelConfig.model}`,
          summary,
          confidence: quality.overall,
          processingTime,
        };
      } catch (error) {
        const processingTime = Date.now() - modelStartTime;
        console.error(`Model ${modelConfig.provider}:${modelConfig.model} failed:`, error);

        return {
          model: `${modelConfig.provider}:${modelConfig.model}`,
          summary: this.createFallbackSummary(cluster),
          confidence: 0,
          processingTime,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    });

    // Wait for all models to complete (with individual timeouts already handled)
    const modelResults = await Promise.all(modelPromises);

    // Filter out completely failed results
    const validResults = modelResults.filter(result => !result.error);

    if (validResults.length === 0) {
      throw new Error('All models failed to generate summaries');
    }

    // Generate ensemble result based on selected method
    const ensembleSummary = await this.generateEnsembleResult(validResults, cluster, method);

    const totalTime = Date.now() - startTime;

    return {
      summary: ensembleSummary,
      confidence: this.calculateEnsembleConfidence(validResults),
      modelResults,
      ensembleMethod: method,
    };
  }

  private async evaluateSummaryQuality(summary: Summary, cluster: NewsCluster): Promise<QualityMetrics> {
    // Calculate various quality metrics
    const coherence = this.calculateCoherence(summary);
    const coverage = this.calculateCoverage(summary, cluster);
    const conciseness = this.calculateConciseness(summary, cluster);
    const relevance = this.calculateRelevance(summary, cluster);
    const factualAccuracy = this.calculateFactualAccuracy(summary, cluster);

    const overall = (
      coherence * 0.25 +
      coverage * 0.25 +
      conciseness * 0.15 +
      relevance * 0.20 +
      factualAccuracy * 0.15
    );

    return {
      coherence,
      coverage,
      conciseness,
      relevance,
      factualAccuracy,
      overall,
    };
  }

  private calculateCoherence(summary: Summary): number {
    // Simple coherence metric based on text flow
    const sentences = summary.summary.split(/[.!?]+/).length;
    const avgWordsPerSentence = summary.summary.split(' ').length / sentences;

    // Optimal coherence: 15-20 words per sentence
    const optimalRange = avgWordsPerSentence >= 15 && avgWordsPerSentence <= 20;
    return optimalRange ? 1.0 : Math.max(0, 1 - Math.abs(avgWordsPerSentence - 17.5) / 17.5);
  }

  private calculateCoverage(summary: Summary, cluster: NewsCluster): number {
    const summaryWords = new Set(summary.summary.toLowerCase().split(/\s+/));
    const clusterWords = new Set(
      cluster.articles.flatMap(article =>
        article.content.toLowerCase().split(/\s+/)
      ).filter(word => word.length > 3) // Filter out short words
    );

    const intersection = new Set([...summaryWords].filter(x => clusterWords.has(x)));
    const union = new Set([...summaryWords, ...clusterWords]);

    // Jaccard similarity
    return intersection.size / union.size;
  }

  private calculateConciseness(summary: Summary, cluster: NewsCluster): number {
    const totalContentLength = cluster.articles.reduce((sum, article) =>
      sum + article.content.length, 0
    );

    const summaryLength = summary.summary.length;
    const compressionRatio = summaryLength / totalContentLength;

    // Optimal compression ratio: 0.1 to 0.3 (10-30% of original length)
    if (compressionRatio >= 0.1 && compressionRatio <= 0.3) {
      return 1.0;
    } else if (compressionRatio < 0.1) {
      return compressionRatio * 10; // Too concise
    } else {
      return Math.max(0, 1 - (compressionRatio - 0.3) / 0.7); // Too verbose
    }
  }

  private calculateRelevance(summary: Summary, cluster: NewsCluster): number {
    const summaryWords = summary.summary.toLowerCase().split(/\s+/);
    const topicWords = cluster.topic.toLowerCase().split(/\s+/);

    // Check if topic words appear in summary
    const topicMatches = topicWords.filter(topicWord =>
      summaryWords.some(summaryWord =>
        summaryWord.includes(topicWord) || topicWord.includes(summaryWord)
      )
    );

    return Math.min(1.0, topicMatches.length / topicWords.length);
  }

  private calculateFactualAccuracy(summary: Summary, cluster: NewsCluster): number {
    // Simple heuristic based on factual language patterns
    const factualIndicators = [
      'according to', 'reported', 'announced', 'stated', 'confirmed',
      'research shows', 'studies indicate', 'data suggests'
    ];

    const summaryLower = summary.summary.toLowerCase();
    const matches = factualIndicators.filter(indicator =>
      summaryLower.includes(indicator)
    );

    // Base score from factual indicators
    let score = Math.min(1.0, matches.length * 0.2);

    // Boost score for summaries that mention sources
    if (summary.sourceCount && summary.sourceCount > 1) {
      score += 0.3;
    }

    // Penalize for overly opinionated language
    const opinionWords = ['best', 'worst', 'amazing', 'terrible', 'incredible'];
    const opinionMatches = opinionWords.filter(word =>
      summaryLower.includes(word)
    );

    score -= opinionMatches.length * 0.1;

    return Math.max(0, Math.min(1, score));
  }

  private async generateEnsembleResult(
    modelResults: Array<{
      model: string;
      summary: Summary;
      confidence: number;
      processingTime: number;
    }>,
    cluster: NewsCluster,
    method: 'weighted_average' | 'majority_vote' | 'consensus'
  ): Promise<Summary> {
    switch (method) {
      case 'weighted_average':
        return this.weightedAverageEnsemble(modelResults, cluster);

      case 'majority_vote':
        return this.majorityVoteEnsemble(modelResults, cluster);

      case 'consensus':
        return this.consensusEnsemble(modelResults, cluster);

      default:
        return this.weightedAverageEnsemble(modelResults, cluster);
    }
  }

  private weightedAverageEnsemble(
    modelResults: Array<{
      model: string;
      summary: Summary;
      confidence: number;
      processingTime: number;
    }>,
    cluster: NewsCluster
  ): Summary {
    // Use the highest confidence result as base
    const bestResult = modelResults.reduce((best, current) =>
      current.confidence > best.confidence ? current : best
    );

    // For now, return the best result
    // In a more sophisticated implementation, we would merge content
    return {
      ...bestResult.summary,
      id: `ensemble-${cluster.id}-${Date.now()}`,
      generatedAt: new Date().toISOString(),
      topicId: cluster.id,
      sourceCount: cluster.articles.length,
    };
  }

  private majorityVoteEnsemble(
    modelResults: Array<{
      model: string;
      summary: Summary;
      confidence: number;
      processingTime: number;
    }>,
    cluster: NewsCluster
  ): Summary {
    // Simple majority vote on sentiment and tags
    const sentiments = modelResults.map(r => r.summary.sentiment);
    const sentimentCounts = sentiments.reduce((acc, sentiment) => {
      acc[sentiment] = (acc[sentiment] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const majoritySentiment = Object.entries(sentimentCounts).reduce((a, b) =>
      sentimentCounts[a[0]] > sentimentCounts[b[0]] ? a : b
    )[0];

    // Combine all tags and take most frequent ones
    const allTags = modelResults.flatMap(r => r.summary.tags);
    const tagCounts = allTags.reduce((acc, tag) => {
      acc[tag] = (acc[tag] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topTags = Object.entries(tagCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([tag]) => tag);

    // Use the highest confidence summary as base and update with majority votes
    const baseSummary = modelResults[0].summary;

    return {
      ...baseSummary,
      sentiment: majoritySentiment as 'Positive' | 'Negative' | 'Neutral',
      tags: topTags,
      id: `ensemble-${cluster.id}-${Date.now()}`,
      generatedAt: new Date().toISOString(),
      topicId: cluster.id,
      sourceCount: cluster.articles.length,
    };
  }

  private consensusEnsemble(
    modelResults: Array<{
      model: string;
      summary: Summary;
      confidence: number;
      processingTime: number;
    }>,
    cluster: NewsCluster
  ): Summary {
    // Find consensus among high-confidence results
    const highConfidenceResults = modelResults.filter(r => r.confidence > 0.7);

    if (highConfidenceResults.length > 0) {
      return this.majorityVoteEnsemble(highConfidenceResults, cluster);
    } else {
      return this.weightedAverageEnsemble(modelResults, cluster);
    }
  }

  private calculateEnsembleConfidence(modelResults: Array<{
    model: string;
    summary: Summary;
    confidence: number;
    processingTime: number;
  }>): number {
    if (modelResults.length === 0) return 0;

    // Weighted average of individual confidences
    const totalWeight = modelResults.reduce((sum, result) => sum + result.confidence, 0);
    const averageConfidence = totalWeight / modelResults.length;

    // Boost confidence if multiple models agree
    const confidenceVariance = this.calculateVariance(modelResults.map(r => r.confidence));
    const agreementBonus = Math.max(0, 1 - confidenceVariance) * 0.2;

    return Math.min(1.0, averageConfidence + agreementBonus);
  }

  private calculateVariance(values: number[]): number {
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    return squaredDiffs.reduce((sum, diff) => sum + diff, 0) / values.length;
  }

  private createFallbackSummary(cluster: NewsCluster): Summary {
    const combinedContent = cluster.articles
      .map(article => `${article.source}: ${article.headline}`)
      .join('\n\n');

    return {
      id: `fallback-${cluster.id}-${Date.now()}`,
      generatedAt: new Date().toISOString(),
      topicId: cluster.id,
      title: `Summary of ${cluster.topic}`,
      summary: `This topic covers articles from ${cluster.articles.length} sources about ${cluster.topic}. A comprehensive AI-generated summary could not be created at this time.`,
      tags: ['news', 'summary-unavailable'],
      keyPoints: [
        `Topic: ${cluster.topic}`,
        `Sources: ${cluster.articles.length}`,
        'AI summarization temporarily unavailable'
      ],
      sentiment: 'Neutral',
      sourceCount: cluster.articles.length,
    };
  }

  // Batch processing for multiple clusters
  async generateMultipleEnsembleSummaries(
    clusters: NewsCluster[],
    method: 'weighted_average' | 'majority_vote' | 'consensus' = 'weighted_average',
    batchSize: number = 3
  ): Promise<EnsembleResult[]> {
    const results: EnsembleResult[] = [];

    for (let i = 0; i < clusters.length; i += batchSize) {
      const batch = clusters.slice(i, i + batchSize);

      const batchPromises = batch.map(cluster =>
        this.generateEnsembleSummary(cluster, method)
      );

      const batchResults = await Promise.allSettled(batchPromises);

      batchResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          console.error(`Failed to generate ensemble summary for cluster ${batch[index].id}:`, result.reason);
        }
      });

      // Small delay between batches to avoid overwhelming the API
      if (i + batchSize < clusters.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return results;
  }

  // Update model configurations
  updateModelConfig(provider: Provider, model: string, updates: Partial<ModelConfig>): void {
    const modelIndex = this.models.findIndex(m => m.provider === provider && m.model === model);

    if (modelIndex >= 0) {
      this.models[modelIndex] = { ...this.models[modelIndex], ...updates };
    }
  }

  addModel(config: ModelConfig): void {
    this.models.push(config);
  }

  removeModel(provider: Provider, model: string): void {
    this.models = this.models.filter(m => !(m.provider === provider && m.model === model));
  }

  getModelConfigs(): ModelConfig[] {
    return [...this.models];
  }
}

// Create singleton instance
export const ensembleService = new EnsembleService();

export default ensembleService;