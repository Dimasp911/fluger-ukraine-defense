/**
 * AI сервіс для аналізу загроз, настроїв та тексту
 */

export enum AnalysisType {
  THREAT_DETECTION = "threat_detection",
  SENTIMENT_ANALYSIS = "sentiment_analysis", 
  REGION_ANALYSIS = "region_analysis",
  TEXT_CLASSIFICATION = "text_classification",
  SUMMARY = "summary"
}

export interface AIResponse {
  analysisType: AnalysisType;
  inputText: string;
  result: Record<string, any>;
  confidence: number;
  processingTime: number;
  timestamp: Date;
  analysisMethod: string;
}

export class AIService {
  private threatKeywords = [
    "тривога", "ракета", "обстріл", "вибух", "загроза", "евакуація",
    "укриття", "повітряна", "артилерія", "дрон", "міна", "снаряд",
    "ворог", "атака", "удар", "руйнування", "бомба", "постріл"
  ];

  private positiveKeywords = [
    "перемога", "успіх", "допомога", "підтримка", "безпека", "мир",
    "відновлення", "розвиток", "надія", "єдність", "захист", "звільнення"
  ];

  private negativeKeywords = [
    "загроза", "небезпека", "руйнування", "втрати", "страх", "паніка",
    "катастрофа", "трагедія", "кризис", "проблема", "смерть", "пошкодження"
  ];

  private militaryKeywords = ["військ", "армія", "зсу", "фронт", "бій", "операція"];
  private civilianKeywords = ["цивільн", "мирн", "житл", "школ", "лікарн", "дитяч"];
  private infrastructureKeywords = ["електр", "вод", "газ", "дорог", "міст", "станц"];
  private emergencyKeywords = ["надзвичайн", "рятувальн", "евакуац", "допомог", "служб"];

  private stats = {
    totalAnalyses: 0,
    threatAnalyses: 0,
    sentimentAnalyses: 0,
    avgProcessingTime: 0,
    startTime: new Date()
  };

  async analyzeThreat(text: string): Promise<AIResponse> {
    const startTime = Date.now();
    
    try {
      const textLower = text.toLowerCase();
      
      // Підрахунок ключових слів загроз
      const foundThreatKeywords = this.threatKeywords.filter(keyword => 
        textLower.includes(keyword)
      );
      
      const threatScore = Math.min(foundThreatKeywords.length / this.threatKeywords.length, 1.0);
      
      // Визначення рівня загрози
      let threatLevel: string;
      if (threatScore >= 0.3) {
        threatLevel = "high";
      } else if (threatScore >= 0.15) {
        threatLevel = "medium";
      } else {
        threatLevel = "low";
      }

      // Підрахунок ваги (кількість слів = важливість)
      const wordCount = text.split(/\s+/).length;
      const weightedScore = threatScore * Math.min(wordCount / 50, 2); // Максимум 2x вага
      
      const confidence = Math.min(weightedScore + (foundThreatKeywords.length * 0.1), 1.0);
      
      const result = {
        threatLevel,
        threatScore: Math.round(threatScore * 1000) / 1000,
        keywordsFound: foundThreatKeywords,
        keywordsCount: foundThreatKeywords.length,
        confidence: Math.round(confidence * 1000) / 1000,
        wordCount,
        recommendations: this.generateThreatRecommendations(threatLevel, foundThreatKeywords)
      };

      const processingTime = Date.now() - startTime;
      this.updateStats('threat', processingTime);

      return {
        analysisType: AnalysisType.THREAT_DETECTION,
        inputText: text,
        result,
        confidence: Math.round(confidence * 1000) / 1000,
        processingTime,
        timestamp: new Date(),
        analysisMethod: "enhanced_keyword_analysis"
      };

    } catch (error) {
      console.error('❌ Помилка аналізу загроз:', error);
      throw new Error('Помилка AI аналізу загроз');
    }
  }

  async analyzeSentiment(text: string): Promise<AIResponse> {
    const startTime = Date.now();
    
    try {
      const textLower = text.toLowerCase();
      
      // Підрахунок позитивних та негативних слів
      const positiveWords = this.positiveKeywords.filter(keyword => 
        textLower.includes(keyword)
      );
      const negativeWords = this.negativeKeywords.filter(keyword => 
        textLower.includes(keyword)
      );
      
      const totalWords = text.split(/\s+/).length;
      let sentimentScore = 0;
      
      if (totalWords > 0) {
        sentimentScore = (positiveWords.length - negativeWords.length) / Math.max(totalWords, 1);
        sentimentScore = Math.max(-1.0, Math.min(1.0, sentimentScore));
      }
      
      // Визначення категорії
      let sentiment: string;
      if (sentimentScore >= 0.1) {
        sentiment = "positive";
      } else if (sentimentScore <= -0.1) {
        sentiment = "negative";
      } else {
        sentiment = "neutral";
      }

      // Розрахунок впевненості
      const wordDensity = (positiveWords.length + negativeWords.length) / Math.max(totalWords, 1);
      const confidence = Math.min(Math.abs(sentimentScore) + wordDensity, 1.0);
      
      const result = {
        sentiment,
        sentimentScore: Math.round(sentimentScore * 1000) / 1000,
        positiveWords,
        negativeWords,
        positiveCount: positiveWords.length,
        negativeCount: negativeWords.length,
        totalWords,
        emotionalIntensity: this.calculateEmotionalIntensity(text),
        recommendations: this.generateSentimentRecommendations(sentiment, sentimentScore)
      };

      const processingTime = Date.now() - startTime;
      this.updateStats('sentiment', processingTime);

      return {
        analysisType: AnalysisType.SENTIMENT_ANALYSIS,
        inputText: text,
        result,
        confidence: Math.round(confidence * 1000) / 1000,
        processingTime,
        timestamp: new Date(),
        analysisMethod: "enhanced_lexicon_analysis"
      };

    } catch (error) {
      console.error('❌ Помилка аналізу настрою:', error);
      throw new Error('Помилка AI аналізу настрою');
    }
  }

  async classifyText(text: string): Promise<AIResponse> {
    const startTime = Date.now();
    
    try {
      const textLower = text.toLowerCase();
      
      // Категорії на основі ключових слів
      const categories = {
        military: this.militaryKeywords,
        civilian: this.civilianKeywords,
        infrastructure: this.infrastructureKeywords,
        emergency: this.emergencyKeywords
      };
      
      const scores: Record<string, number> = {};
      for (const [category, keywords] of Object.entries(categories)) {
        const foundKeywords = keywords.filter(keyword => textLower.includes(keyword));
        scores[category] = foundKeywords.length / keywords.length;
      }
      
      // Найбільш ймовірна категорія
      const bestCategory = Object.keys(scores).reduce((a, b) => 
        scores[a] > scores[b] ? a : b
      );
      const confidence = scores[bestCategory] || 0.0;
      
      const result = {
        category: confidence > 0 ? bestCategory : "general",
        confidence: Math.round(confidence * 1000) / 1000,
        allScores: Object.fromEntries(
          Object.entries(scores).map(([k, v]) => [k, Math.round(v * 1000) / 1000])
        ),
        priority: this.calculatePriority(bestCategory, confidence),
        tags: this.generateTags(text, bestCategory)
      };

      const processingTime = Date.now() - startTime;
      this.updateStats('classification', processingTime);

      return {
        analysisType: AnalysisType.TEXT_CLASSIFICATION,
        inputText: text,
        result,
        confidence: Math.round(confidence * 1000) / 1000,
        processingTime,
        timestamp: new Date(),
        analysisMethod: "multi_category_classification"
      };

    } catch (error) {
      console.error('❌ Помилка класифікації тексту:', error);
      throw new Error('Помилка AI класифікації');
    }
  }

  async generateSummary(text: string, maxLength: number = 200): Promise<AIResponse> {
    const startTime = Date.now();
    
    try {
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
      
      // Простий алгоритм: беремо перші кілька речень
      const summaryParts = [];
      let currentLength = 0;
      
      for (const sentence of sentences) {
        const trimmedSentence = sentence.trim();
        if (!trimmedSentence) continue;
        
        if (currentLength + trimmedSentence.length <= maxLength) {
          summaryParts.push(trimmedSentence);
          currentLength += trimmedSentence.length;
        } else {
          break;
        }
      }
      
      let summary = summaryParts.join('. ');
      if (summary && !summary.match(/[.!?]$/)) {
        summary += '.';
      }
      
      const compressionRatio = text.length > 0 ? summary.length / text.length : 0;
      
      const result = {
        summary,
        originalLength: text.length,
        summaryLength: summary.length,
        compressionRatio: Math.round(compressionRatio * 1000) / 1000,
        sentencesOriginal: sentences.length,
        sentencesUsed: summaryParts.length,
        keyPoints: this.extractKeyPoints(text)
      };

      const processingTime = Date.now() - startTime;
      this.updateStats('summary', processingTime);

      return {
        analysisType: AnalysisType.SUMMARY,
        inputText: text,
        result,
        confidence: Math.min(0.8, compressionRatio + 0.2), // Базова впевненість
        processingTime,
        timestamp: new Date(),
        analysisMethod: "extractive_summarization"
      };

    } catch (error) {
      console.error('❌ Помилка генерації резюме:', error);
      throw new Error('Помилка AI генерації резюме');
    }
  }

  async analyzeComprehensive(text: string): Promise<{
    threat: AIResponse;
    sentiment: AIResponse;
    classification: AIResponse;
    summary: AIResponse;
    overallAssessment: {
      riskLevel: string;
      urgency: string;
      actionRequired: string[];
      confidence: number;
    };
  }> {
    try {
      const [threat, sentiment, classification, summary] = await Promise.all([
        this.analyzeThreat(text),
        this.analyzeSentiment(text),
        this.classifyText(text),
        this.generateSummary(text)
      ]);

      const overallAssessment = this.calculateOverallAssessment(
        threat, sentiment, classification
      );

      return {
        threat,
        sentiment,
        classification,
        summary,
        overallAssessment
      };

    } catch (error) {
      console.error('❌ Помилка комплексного аналізу:', error);
      throw new Error('Помилка комплексного AI аналізу');
    }
  }

  getStats() {
    const uptime = Date.now() - this.stats.startTime.getTime();
    return {
      ...this.stats,
      uptime: Math.round(uptime / 1000), // секунди
      analysesPerSecond: this.stats.totalAnalyses / Math.max(uptime / 1000, 1)
    };
  }

  private updateStats(analysisType: string, processingTime: number) {
    this.stats.totalAnalyses++;
    
    if (analysisType === 'threat') {
      this.stats.threatAnalyses++;
    } else if (analysisType === 'sentiment') {
      this.stats.sentimentAnalyses++;
    }

    // Оновлення середнього часу обробки
    this.stats.avgProcessingTime = 
      (this.stats.avgProcessingTime * (this.stats.totalAnalyses - 1) + processingTime) / 
      this.stats.totalAnalyses;
  }

  private calculateEmotionalIntensity(text: string): number {
    const intensityWords = ['дуже', 'надзвичайно', 'критично', 'терміново', 'негайно'];
    const textLower = text.toLowerCase();
    const intensity = intensityWords.reduce((sum, word) => 
      sum + (textLower.includes(word) ? 1 : 0), 0
    );
    return Math.min(intensity / 3, 1.0); // Нормалізація
  }

  private generateThreatRecommendations(threatLevel: string, keywords: string[]): string[] {
    const recommendations = [];
    
    if (threatLevel === 'high') {
      recommendations.push('Негайно повідомити відповідні служби');
      recommendations.push('Підготувати план евакуації');
      recommendations.push('Перевірити системи оповіщення');
    } else if (threatLevel === 'medium') {
      recommendations.push('Підвищити рівень готовності');
      recommendations.push('Моніторити ситуацію');
      recommendations.push('Інформувати персонал');
    } else {
      recommendations.push('Продовжити стандартний моніторинг');
    }

    if (keywords.includes('повітряна')) {
      recommendations.push('Активувати систему ППО');
    }
    if (keywords.includes('артилерія')) {
      recommendations.push('Евакуювати прифронтові зони');
    }

    return recommendations;
  }

  private generateSentimentRecommendations(sentiment: string, score: number): string[] {
    const recommendations = [];
    
    if (sentiment === 'negative' && score < -0.3) {
      recommendations.push('Розглянути психологічну підтримку');
      recommendations.push('Покращити інформаційну політику');
    } else if (sentiment === 'positive') {
      recommendations.push('Використати для підняття моралу');
      recommendations.push('Поширити позитивні новини');
    }

    return recommendations;
  }

  private calculatePriority(category: string, confidence: number): string {
    if (category === 'emergency' && confidence > 0.5) return 'urgent';
    if (category === 'military' && confidence > 0.3) return 'high';
    if (confidence > 0.6) return 'medium';
    return 'low';
  }

  private generateTags(text: string, category: string): string[] {
    const tags = [category];
    const textLower = text.toLowerCase();
    
    if (textLower.includes('київ')) tags.push('kyiv');
    if (textLower.includes('харків')) tags.push('kharkiv');
    if (textLower.includes('дніпро')) tags.push('dnipro');
    if (textLower.includes('одеса')) tags.push('odesa');
    if (textLower.includes('львів')) tags.push('lviv');

    return tags;
  }

  private extractKeyPoints(text: string): string[] {
    // Простий алгоритм - перші речення з ключовими словами
    const sentences = text.split(/[.!?]+/);
    const keyPoints = [];
    
    for (const sentence of sentences.slice(0, 3)) {
      const trimmed = sentence.trim();
      if (trimmed.length > 20) {
        keyPoints.push(trimmed);
      }
    }
    
    return keyPoints;
  }

  private calculateOverallAssessment(
    threat: AIResponse,
    sentiment: AIResponse,
    classification: AIResponse
  ) {
    const threatLevel = threat.result.threatLevel;
    const sentimentScore = sentiment.result.sentimentScore;
    const category = classification.result.category;
    
    let riskLevel = 'low';
    let urgency = 'normal';
    const actionRequired = [];
    
    // Визначення загального рівня ризику
    if (threatLevel === 'high' || (category === 'emergency' && classification.confidence > 0.5)) {
      riskLevel = 'critical';
      urgency = 'immediate';
      actionRequired.push('Негайні дії', 'Повідомити керівництво');
    } else if (threatLevel === 'medium' || sentimentScore < -0.5) {
      riskLevel = 'medium';
      urgency = 'elevated';
      actionRequired.push('Підвищена готовність');
    }
    
    if (category === 'military') {
      actionRequired.push('Військове координування');
    }
    if (sentimentScore < -0.3) {
      actionRequired.push('Психологічна підтримка');
    }
    
    const avgConfidence = (threat.confidence + sentiment.confidence + classification.confidence) / 3;
    
    return {
      riskLevel,
      urgency,
      actionRequired,
      confidence: Math.round(avgConfidence * 1000) / 1000
    };
  }
}

export const aiService = new AIService();