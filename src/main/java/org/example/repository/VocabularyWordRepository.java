package org.example.repository;

import org.example.entity.VocabularyWord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface VocabularyWordRepository extends JpaRepository<VocabularyWord, Long> {
    List<VocabularyWord> findTop40ByVocabularySetVocabularySetIdOrderByWordTextAsc(Long vocabularySetId);

    List<VocabularyWord> findByVocabularySetVocabularySetIdOrderByWordTextAsc(Long vocabularySetId);

    @Query("""
            select w
            from VocabularyWord w
            where w.vocabularySet.vocabularySetId = :setId
              and (w.isActive is null or w.isActive = true)
            """)
    List<VocabularyWord> findAllActiveByVocabularySetId(@Param("setId") Long vocabularySetId);

    long countByVocabularySetTopicTopicId(Long topicId);

    @Query("""
            select count(w)
            from VocabularyWord w
            where w.vocabularySet.topic.topicId = :topicId
              and (w.vocabularySet.isActive is null or w.vocabularySet.isActive = true)
              and (w.isActive is null or w.isActive = true)
            """)
    long countActiveWordsByTopicId(@Param("topicId") Long topicId);

    @Query("""
            select w
            from VocabularyWord w
            where w.vocabularySet.vocabularySetId = :setId
              and (w.isActive is null or w.isActive = true)
              and (
                  :cefrMode = 'ALL'
                  or (:cefrMode = 'UNKNOWN' and (w.levelCefr is null or trim(w.levelCefr) = ''))
                  or (:cefrMode = 'EXACT' and upper(w.levelCefr) = :cefrExact)
              )
              and (
                  :searchPattern is null
                  or lower(w.wordText) like :searchPattern
                  or lower(coalesce(w.meaningVi, '')) like :searchPattern
                  or lower(coalesce(w.meaningEn, '')) like :searchPattern
              )
            """)
    Page<VocabularyWord> searchActiveWordsBySetId(
            @Param("setId") Long setId,
            @Param("cefrMode") String cefrMode,
            @Param("cefrExact") String cefrExact,
            @Param("searchPattern") String searchPattern,
            Pageable pageable
    );

    Optional<VocabularyWord> findByVocabularySetVocabularySetIdAndNormalizedText(Long vocabularySetId, String normalizedText);

    Optional<VocabularyWord> findFirstByNormalizedTextIgnoreCaseAndIsActiveTrue(String normalizedText);
}
