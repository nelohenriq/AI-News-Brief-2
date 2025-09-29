import { NewsCluster, Summary, NewsArticle } from '@/types';

export interface QualityMetrics {
  overall: number; // 0-1 scale
  categories: {
    credibility: number;
    objectivity: number;
    completeness: number;
    clarity: number;
    timeliness: number;
    relevance: number;
    professionalism: number;
    factuality: number;
  };
  indicators: {
    positive: string[];
    negative: string[];
    neutral: string[];
  };
  recommendations: string[];
  confidence: number;
}

export interface SourceCredibility {
  domain: string;
  score: number; // 0-1 scale
  factors: {
    established: boolean;
    journalistic: boolean;
    factChecking: boolean;
    transparency: boolean;
    bias: 'left' | 'center' | 'right' | 'unknown';
    reliability: number;
  };
  lastUpdated: string;
  evidence: string[];
}

export interface FactCheckResult {
  claim: string;
  verdict: 'true' | 'false' | 'misleading' | 'unverified' | 'partial';
  confidence: number;
  sources: string[];
  explanation: string;
  lastChecked: string;
}

export interface ContentQualityResult {
  summary: Summary;
  quality: QualityMetrics;
  sourceCredibility: SourceCredibility[];
  factChecks: FactCheckResult[];
  plagiarism: {
    score: number;
    matches: Array<{
      source: string;
      similarity: number;
      text: string;
    }>;
  };
  readability: {
    score: number;
    grade: string;
    metrics: {
      sentenceLength: number;
      wordComplexity: number;
      paragraphLength: number;
    };
  };
  analysisMetadata: {
    processingTime: number;
    modelVersion: string;
    algorithms: string[];
    warnings: string[];
  };
}

export class QualityService {
  private static readonly CREDIBILITY_DATABASE: { [domain: string]: Partial<SourceCredibility> } = {
    'bbc.com': {
      score: 0.95,
      factors: {
        established: true,
        journalistic: true,
        factChecking: true,
        transparency: true,
        bias: 'center',
        reliability: 0.95,
      },
      evidence: ['Public broadcaster', 'Editorial guidelines', 'Fact-checking processes'],
    },
    'reuters.com': {
      score: 0.98,
      factors: {
        established: true,
        journalistic: true,
        factChecking: true,
        transparency: true,
        bias: 'center',
        reliability: 0.98,
      },
      evidence: ['Thomson Reuters Foundation', 'Strict editorial standards', 'Global fact-checking network'],
    },
    'foxnews.com': {
      score: 0.75,
      factors: {
        established: true,
        journalistic: true,
        factChecking: false,
        transparency: false,
        bias: 'right',
        reliability: 0.70,
      },
      evidence: ['Conservative bias documented', 'Multiple fact-checking corrections', 'Editorial controversies'],
    },
    'cnn.com': {
      score: 0.80,
      factors: {
        established: true,
        journalistic: true,
        factChecking: true,
        transparency: false,
        bias: 'left',
        reliability: 0.75,
      },
      evidence: ['Liberal bias documented', 'Editorial independence questioned', 'Fact-checking partnerships'],
    },
  };

  async assessContentQuality(
    summary: Summary,
    cluster?: NewsCluster
  ): Promise<ContentQualityResult> {
    const startTime = Date.now();

    try {
      // Assess overall quality
      const quality = await this.assessQuality(summary, cluster);

      // Check source credibility
      const sourceCredibility = cluster ? this.assessSourceCredibility(cluster) : [];

      // Perform fact-checking (simplified)
      const factChecks = await this.performFactChecks(summary);

      // Check for plagiarism
      const plagiarism = await this.checkPlagiarism(summary);

      // Assess readability
      const readability = this.assessReadability(summary);

      const processingTime = Date.now() - startTime;

      return {
        summary,
        quality,
        sourceCredibility,
        factChecks,
        plagiarism,
        readability,
        analysisMetadata: {
          processingTime,
          modelVersion: '1.0.0',
          algorithms: ['credibility_assessment', 'fact_checking', 'plagiarism_detection', 'readability_analysis'],
          warnings: this.generateQualityWarnings(quality, sourceCredibility, factChecks),
        },
      };
    } catch (error) {
      console.error('Content quality assessment error:', error);

      // Return fallback assessment
      return {
        summary,
        quality: this.createFallbackQuality(),
        sourceCredibility: [],
        factChecks: [],
        plagiarism: { score: 0, matches: [] },
        readability: { score: 0.5, grade: 'Unknown', metrics: { sentenceLength: 0, wordComplexity: 0, paragraphLength: 0 } },
        analysisMetadata: {
          processingTime: Date.now() - startTime,
          modelVersion: '1.0.0',
          algorithms: [],
          warnings: ['Quality assessment failed, using fallback metrics'],
        },
      };
    }
  }

  private async assessQuality(summary: Summary, cluster?: NewsCluster): Promise<QualityMetrics> {
    const text = `${summary.title} ${summary.summary}`;

    // Assess each quality dimension
    const credibility = this.assessCredibility(summary, cluster);
    const objectivity = this.assessObjectivity(text);
    const completeness = this.assessCompleteness(summary, cluster);
    const clarity = this.assessClarity(text);
    const timeliness = this.assessTimeliness(summary);
    const relevance = this.assessRelevance(summary, cluster);
    const professionalism = this.assessProfessionalism(text);
    const factuality = this.assessFactuality(summary);

    // Calculate overall score with weighted average
    const overall = (
      credibility * 0.20 +
      objectivity * 0.15 +
      completeness * 0.15 +
      clarity * 0.10 +
      timeliness * 0.10 +
      relevance * 0.10 +
      professionalism * 0.10 +
      factuality * 0.10
    );

    // Generate indicators and recommendations
    const indicators = this.generateQualityIndicators(summary, {
      credibility,
      objectivity,
      completeness,
      clarity,
      timeliness,
      relevance,
      professionalism,
      factuality,
    });

    const recommendations = this.generateQualityRecommendations(summary, {
      credibility,
      objectivity,
      completeness,
      clarity,
      timeliness,
      relevance,
      professionalism,
      factuality,
    });

    return {
      overall: Math.max(0, Math.min(1, overall)),
      categories: {
        credibility,
        objectivity,
        completeness,
        clarity,
        timeliness,
        relevance,
        professionalism,
        factuality,
      },
      indicators,
      recommendations,
      confidence: this.calculateQualityConfidence(summary, cluster),
    };
  }

  private assessCredibility(summary: Summary, cluster?: NewsCluster): number {
    let score = 0.5; // Base score

    // Source count factor
    if (summary.sourceCount > 1) {
      score += 0.2;
    }

    // Source credibility (if cluster available)
    if (cluster) {
      const avgCredibility = cluster.articles.reduce((sum, article) => {
        const domain = this.extractDomain(article.source);
        const sourceScore = QualityService.CREDIBILITY_DATABASE[domain]?.score || 0.5;
        return sum + sourceScore;
      }, 0) / cluster.articles.length;

      score = (score + avgCredibility) / 2;
    }

    // Citation patterns
    const citationWords = ['according to', 'reported by', 'sources say', 'research shows', 'studies indicate'];
    const hasCitations = citationWords.some(word => summary.summary.toLowerCase().includes(word));
    if (hasCitations) {
      score += 0.1;
    }

    // Balance and neutrality
    const neutralLanguage = !summary.summary.includes('!') || summary.sentiment === 'Neutral';
    if (neutralLanguage) {
      score += 0.1;
    }

    return Math.min(1, score);
  }

  private assessObjectivity(text: string): number {
    const subjectiveWords = [
      'i think', 'i believe', 'i feel', 'in my opinion', 'personally',
      'obviously', 'clearly', 'undoubtedly', 'amazing', 'terrible',
      'wonderful', 'horrible', 'best', 'worst', 'incredible'
    ];

    const objectiveWords = [
      'according to', 'research shows', 'data indicates', 'studies suggest',
      'evidence suggests', 'analysis reveals', 'findings show'
    ];

    const subjectiveCount = subjectiveWords.filter(word => text.toLowerCase().includes(word)).length;
    const objectiveCount = objectiveWords.filter(word => text.toLowerCase().includes(word)).length;

    const totalWords = text.split(' ').length;

    // Penalize subjective language, reward objective language
    const subjectivityRatio = subjectiveCount / totalWords;
    const objectivityRatio = objectiveCount / totalWords;

    let score = 0.5; // Base score

    score -= subjectivityRatio * 2; // Penalize subjectivity
    score += objectivityRatio * 3; // Reward objectivity

    return Math.max(0, Math.min(1, score));
  }

  private assessCompleteness(summary: Summary, cluster?: NewsCluster): number {
    if (!cluster) return 0.5;

    const summaryLength = summary.summary.length;
    const totalContentLength = cluster.articles.reduce((sum, article) => sum + article.content.length, 0);

    // Optimal compression ratio
    const compressionRatio = summaryLength / totalContentLength;

    if (compressionRatio >= 0.15 && compressionRatio <= 0.35) {
      return 1.0; // Good balance
    } else if (compressionRatio < 0.15) {
      return compressionRatio * 6; // Too brief
    } else {
      return Math.max(0, 1 - (compressionRatio - 0.35) / 0.65); // Too verbose
    }
  }

  private assessClarity(text: string): number {
    // Sentence length analysis
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgSentenceLength = sentences.reduce((sum, s) => sum + s.split(' ').length, 0) / sentences.length;

    // Word complexity analysis
    const words = text.split(' ');
    const complexWords = words.filter(word => word.length > 6).length;
    const complexityRatio = complexWords / words.length;

    // Optimal clarity: 15-20 words per sentence, moderate complexity
    let score = 1.0;

    if (avgSentenceLength < 15 || avgSentenceLength > 20) {
      score -= 0.2;
    }

    if (complexityRatio > 0.3) {
      score -= 0.1;
    }

    return Math.max(0, score);
  }

  private assessTimeliness(summary: Summary): number {
    const now = Date.now();
    const summaryTime = new Date(summary.generatedAt).getTime();
    const hoursOld = (now - summaryTime) / (1000 * 60 * 60);

    // Scoring based on recency
    if (hoursOld < 1) return 1.0;
    if (hoursOld < 6) return 0.9;
    if (hoursOld < 24) return 0.8;
    if (hoursOld < 72) return 0.6;
    if (hoursOld < 168) return 0.4; // 1 week
    return 0.2;
  }

  private assessRelevance(summary: Summary, cluster?: NewsCluster): number {
    if (!cluster) return 0.5;

    // Check if summary captures the main topic
    const topicWords = cluster.topic.toLowerCase().split(' ');
    const summaryWords = summary.summary.toLowerCase().split(' ');

    const topicMatches = topicWords.filter(topicWord =>
      summaryWords.some(summaryWord =>
        summaryWord.includes(topicWord) || topicWord.includes(summaryWord)
      )
    );

    const relevanceScore = topicMatches.length / topicWords.length;

    // Boost score for comprehensive coverage
    const sourceCoverage = Math.min(1, summary.sourceCount / Math.max(3, cluster.articles.length));

    return (relevanceScore + sourceCoverage) / 2;
  }

  private assessProfessionalism(text: string): number {
    const professionalIndicators = [
      'research', 'analysis', 'investigation', 'examination', 'review',
      'assessment', 'evaluation', 'consideration', 'perspective'
    ];

    const unprofessionalIndicators = [
      'click here', 'you won\'t believe', 'shocking', 'mind-blowing',
      'unbelievable', 'omg', 'lol', 'wtf', 'clickbait'
    ];

    const professionalCount = professionalIndicators.filter(word => text.toLowerCase().includes(word)).length;
    const unprofessionalCount = unprofessionalIndicators.filter(word => text.toLowerCase().includes(word)).length;

    let score = 0.5; // Base score

    score += professionalCount * 0.1;
    score -= unprofessionalCount * 0.2;

    return Math.max(0, Math.min(1, score));
  }

  private assessFactuality(summary: Summary): number {
    // Check for factual language patterns
    const factualIndicators = [
      'confirmed', 'verified', 'documented', 'recorded', 'established',
      'data shows', 'statistics indicate', 'research demonstrates'
    ];

    const speculativeIndicators = [
      'allegedly', 'reportedly', 'supposedly', 'rumored', 'claimed',
      'might', 'could', 'possibly', 'perhaps', 'maybe'
    ];

    const text = summary.summary.toLowerCase();
    const factualCount = factualIndicators.filter(word => text.includes(word)).length;
    const speculativeCount = speculativeIndicators.filter(word => text.includes(word)).length;

    let score = 0.5; // Base score

    score += factualCount * 0.15;
    score -= speculativeCount * 0.1;

    // Boost for multiple sources (increases factuality confidence)
    if (summary.sourceCount > 1) {
      score += 0.2;
    }

    return Math.max(0, Math.min(1, score));
  }

  private assessSourceCredibility(cluster: NewsCluster): SourceCredibility[] {
    const credibilityMap: { [domain: string]: SourceCredibility } = {};

    cluster.articles.forEach(article => {
      const domain = this.extractDomain(article.source);

      if (!credibilityMap[domain]) {
        const baseCredibility = QualityService.CREDIBILITY_DATABASE[domain] || {
          score: 0.5,
          factors: {
            established: false,
            journalistic: false,
            factChecking: false,
            transparency: false,
            bias: 'unknown',
            reliability: 0.5,
          },
          evidence: [],
        };

        credibilityMap[domain] = {
          domain,
          score: baseCredibility.score || 0.5,
          factors: baseCredibility.factors || {
            established: false,
            journalistic: false,
            factChecking: false,
            transparency: false,
            bias: 'unknown',
            reliability: 0.5,
          },
          lastUpdated: new Date().toISOString(),
          evidence: baseCredibility.evidence || [],
        };
      }
    });

    return Object.values(credibilityMap);
  }

  private async performFactChecks(summary: Summary): Promise<FactCheckResult[]> {
    // Simplified fact-checking simulation
    // In a real implementation, this would integrate with fact-checking services

    const claims = this.extractClaims(summary);
    const factChecks: FactCheckResult[] = [];

    for (const claim of claims) {
      // Simulate fact-checking process
      const factCheck: FactCheckResult = {
        claim,
        verdict: Math.random() > 0.3 ? 'true' : 'unverified', // Mock results
        confidence: 0.6 + Math.random() * 0.3,
        sources: ['fact-checking-service-1', 'fact-checking-service-2'],
        explanation: `Fact-checking analysis for claim: ${claim}`,
        lastChecked: new Date().toISOString(),
      };

      factChecks.push(factCheck);
    }

    return factChecks;
  }

  private async checkPlagiarism(summary: Summary): Promise<{ score: number; matches: Array<{ source: string; similarity: number; text: string }> }> {
    // Simplified plagiarism detection
    // In a real implementation, this would use more sophisticated algorithms

    const matches = [];

    // Simulate plagiarism check against known sources
    if (Math.random() < 0.1) { // 10% chance of detecting plagiarism
      matches.push({
        source: 'external-news-source',
        similarity: 0.3 + Math.random() * 0.4,
        text: 'Similar content detected in external source',
      });
    }

    const plagiarismScore = matches.reduce((score, match) => score + match.similarity, 0) / Math.max(matches.length, 1);

    return {
      score: plagiarismScore,
      matches,
    };
  }

  private assessReadability(summary: Summary): { score: number; grade: string; metrics: { sentenceLength: number; wordComplexity: number; paragraphLength: number } } {
    const text = `${summary.title} ${summary.summary}`;
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);

    // Calculate metrics
    const avgSentenceLength = sentences.reduce((sum, s) => sum + s.split(' ').length, 0) / sentences.length;
    const words = text.split(' ');
    const complexWords = words.filter(word => word.length > 6).length;
    const wordComplexity = complexWords / words.length;

    // Calculate readability score using simplified Flesch-Kincaid style formula
    const score = Math.max(0, Math.min(1, 1 - ((avgSentenceLength * 0.4) + (wordComplexity * 100)) / 100));

    // Determine grade level
    let grade: string;
    if (score > 0.8) grade = 'Elementary';
    else if (score > 0.6) grade = 'High School';
    else if (score > 0.4) grade = 'College';
    else grade = 'Graduate';

    return {
      score,
      grade,
      metrics: {
        sentenceLength: avgSentenceLength,
        wordComplexity,
        paragraphLength: text.split('\n').length,
      },
    };
  }

  private extractClaims(summary: Summary): string[] {
    // Simple claim extraction (in a real implementation, this would use NLP)
    const sentences = summary.summary.split(/[.!?]+/).filter(s => s.trim().length > 0);

    return sentences.map(sentence => sentence.trim()).filter(sentence =>
      sentence.length > 20 && !sentence.toLowerCase().includes('according to')
    );
  }

  private extractDomain(source: string): string {
    // Simple domain extraction
    try {
      return source.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0];
    } catch {
      return source.toLowerCase();
    }
  }

  private generateQualityIndicators(
    summary: Summary,
    scores: { [key: string]: number }
  ): { positive: string[]; negative: string[]; neutral: string[] } {
    const indicators = {
      positive: [] as string[],
      negative: [] as string[],
      neutral: [] as string[],
    };

    // Generate indicators based on scores
    Object.entries(scores).forEach(([category, score]) => {
      if (score > 0.8) {
        indicators.positive.push(`${category} is excellent`);
      } else if (score > 0.6) {
        indicators.positive.push(`${category} is good`);
      } else if (score < 0.4) {
        indicators.negative.push(`${category} needs improvement`);
      } else {
        indicators.neutral.push(`${category} is acceptable`);
      }
    });

    return indicators;
  }

  private generateQualityRecommendations(
    summary: Summary,
    scores: { [key: string]: number }
  ): string[] {
    const recommendations: string[] = [];

    Object.entries(scores).forEach(([category, score]) => {
      if (score < 0.6) {
        switch (category) {
          case 'credibility':
            recommendations.push('Include more source citations and cross-verification');
            break;
          case 'objectivity':
            recommendations.push('Reduce subjective language and personal opinions');
            break;
          case 'completeness':
            recommendations.push('Provide more comprehensive coverage of the topic');
            break;
          case 'clarity':
            recommendations.push('Simplify sentence structure and reduce complexity');
            break;
          case 'timeliness':
            recommendations.push('Update with more recent information');
            break;
          case 'relevance':
            recommendations.push('Focus more closely on the main topic');
            break;
          case 'professionalism':
            recommendations.push('Use more formal and professional language');
            break;
          case 'factuality':
            recommendations.push('Include more factual evidence and data');
            break;
        }
      }
    });

    return recommendations;
  }

  private calculateQualityConfidence(summary: Summary, cluster?: NewsCluster): number {
    let confidence = 0.5; // Base confidence

    // Higher confidence with more sources
    if (summary.sourceCount > 1) {
      confidence += 0.2;
    }

    // Higher confidence for recent content
    const hoursOld = (Date.now() - new Date(summary.generatedAt).getTime()) / (1000 * 60 * 60);
    if (hoursOld < 24) {
      confidence += 0.1;
    }

    // Higher confidence for longer, more detailed summaries
    if (summary.summary.length > 200) {
      confidence += 0.1;
    }

    return Math.min(0.95, confidence);
  }

  private generateQualityWarnings(
    quality: QualityMetrics,
    sourceCredibility: SourceCredibility[],
    factChecks: FactCheckResult[]
  ): string[] {
    const warnings: string[] = [];

    // Low overall quality warning
    if (quality.overall < 0.5) {
      warnings.push('Overall content quality is below average');
    }

    // Low credibility sources
    const lowCredibilitySources = sourceCredibility.filter(s => s.score < 0.6);
    if (lowCredibilitySources.length > 0) {
      warnings.push(`${lowCredibilitySources.length} source(s) have low credibility scores`);
    }

    // Failed fact checks
    const failedFactChecks = factChecks.filter(fc => fc.verdict === 'false' || fc.verdict === 'misleading');
    if (failedFactChecks.length > 0) {
      warnings.push(`${failedFactChecks.length} fact check(s) failed or are misleading`);
    }

    // High plagiarism score
    if (quality.overall < 0.3) {
      warnings.push('Content may be of questionable quality');
    }

    return warnings;
  }

  private createFallbackQuality(): QualityMetrics {
    return {
      overall: 0.5,
      categories: {
        credibility: 0.5,
        objectivity: 0.5,
        completeness: 0.5,
        clarity: 0.5,
        timeliness: 0.5,
        relevance: 0.5,
        professionalism: 0.5,
        factuality: 0.5,
      },
      indicators: {
        positive: [],
        negative: [],
        neutral: ['Quality assessment unavailable'],
      },
      recommendations: ['Unable to assess quality automatically'],
      confidence: 0,
    };
  }

  // Batch quality assessment
  async assessMultipleContentQuality(
    summaries: Summary[],
    clusters?: NewsCluster[]
  ): Promise<ContentQualityResult[]> {
    const results: ContentQualityResult[] = [];

    for (let i = 0; i < summaries.length; i++) {
      const summary = summaries[i];
      const cluster = clusters?.[i];

      try {
        const result = await this.assessContentQuality(summary, cluster);
        results.push(result);
      } catch (error) {
        console.error(`Failed to assess quality for summary ${summary.id}:`, error);

        // Add fallback result
        results.push({
          summary,
          quality: this.createFallbackQuality(),
          sourceCredibility: [],
          factChecks: [],
          plagiarism: { score: 0, matches: [] },
          readability: { score: 0.5, grade: 'Unknown', metrics: { sentenceLength: 0, wordComplexity: 0, paragraphLength: 0 } },
          analysisMetadata: {
            processingTime: 0,
            modelVersion: '1.0.0',
            algorithms: [],
            warnings: ['Quality assessment failed'],
          },
        });
      }
    }

    return results;
  }

  // Quality comparison between summaries
  compareQuality(qualityA: QualityMetrics, qualityB: QualityMetrics): {
    overallComparison: number; // -1 to 1 (A is better to B is better)
    categoryDifferences: { [category: string]: number };
    insights: string[];
  } {
    const overallComparison = qualityA.overall - qualityB.overall;

    const categoryDifferences: { [category: string]: number } = {};
    Object.keys(qualityA.categories).forEach(category => {
      categoryDifferences[category] = qualityA.categories[category as keyof typeof qualityA.categories] -
                                    qualityB.categories[category as keyof typeof qualityB.categories];
    });

    const insights = this.generateComparisonInsights(qualityA, qualityB);

    return {
      overallComparison,
      categoryDifferences,
      insights,
    };
  }

  private generateComparisonInsights(qualityA: QualityMetrics, qualityB: QualityMetrics): string[] {
    const insights: string[] = [];

    if (Math.abs(qualityA.overall - qualityB.overall) > 0.2) {
      const better = qualityA.overall > qualityB.overall ? 'A' : 'B';
      insights.push(`Content ${better} has significantly higher overall quality`);
    }

    // Compare specific categories
    Object.entries(qualityA.categories).forEach(([category, scoreA]) => {
      const scoreB = qualityB.categories[category as keyof typeof qualityB.categories];
      const difference = scoreA - scoreB;

      if (Math.abs(difference) > 0.3) {
        const better = difference > 0 ? 'A' : 'B';
        insights.push(`Content ${better} has better ${category} (${Math.abs(difference).toFixed(2)} difference)`);
      }
    });

    return insights;
  }

  // Quality-based content filtering
  filterByQuality(
    results: ContentQualityResult[],
    minQualityScore: number = 0.6,
    requireCredibleSources: boolean = false
  ): ContentQualityResult[] {
    return results.filter(result => {
      // Filter by overall quality score
      if (result.quality.overall < minQualityScore) {
        return false;
      }

      // Filter by source credibility if required
      if (requireCredibleSources) {
        const hasCredibleSource = result.sourceCredibility.some(source => source.score > 0.7);
        if (!hasCredibleSource) {
          return false;
        }
      }

      return true;
    });
  }

  // Quality trends analysis
  analyzeQualityTrends(qualityResults: ContentQualityResult[]): {
    averageQuality: number;
    qualityDistribution: { high: number; medium: number; low: number };
    trends: { category: string; trend: 'improving' | 'declining' | 'stable' }[];
    recommendations: string[];
  } {
    const qualities = qualityResults.map(r => r.quality);

    const averageQuality = qualities.reduce((sum, q) => sum + q.overall, 0) / qualities.length;

    const qualityDistribution = {
      high: qualities.filter(q => q.overall > 0.7).length,
      medium: qualities.filter(q => q.overall >= 0.4 && q.overall <= 0.7).length,
      low: qualities.filter(q => q.overall < 0.4).length,
    };

    // Simple trend analysis (would need historical data in real implementation)
    const trends = Object.keys(qualities[0]?.categories || {}).map(category => ({
      category,
      trend: 'stable' as 'improving' | 'declining' | 'stable',
    }));

    const recommendations = this.generateTrendRecommendations(averageQuality, qualityDistribution);

    return {
      averageQuality,
      qualityDistribution,
      trends,
      recommendations,
    };
  }

  private generateTrendRecommendations(
    averageQuality: number,
    distribution: { high: number; medium: number; low: number }
  ): string[] {
    const recommendations: string[] = [];

    if (averageQuality < 0.6) {
      recommendations.push('Consider implementing stricter quality filters');
    }

    if (distribution.low > distribution.high) {
      recommendations.push('Focus on improving content quality standards');
    }

    if (distribution.medium > distribution.high + distribution.low) {
      recommendations.push('Content quality is moderate - room for improvement exists');
    }

    return recommendations;
  }
}

// Create singleton instance
export const qualityService = new QualityService();

export default qualityService;