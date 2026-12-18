package com.accessrevocation.repository;

import com.accessrevocation.entity.AccessHistory;
import com.accessrevocation.enums.AccessAction;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface AccessHistoryRepository extends MongoRepository<AccessHistory, String> {

    List<AccessHistory> findByTargetUserIdOrderByTimestampDesc(String targetUserId);

    Optional<AccessHistory> findFirstByTargetUserIdOrderByTimestampDesc(String targetUserId);

    List<AccessHistory> findTop20ByOrderByTimestampDesc();

    List<AccessHistory> findAllByOrderByTimestampDesc();

    List<AccessHistory> findByActionOrderByTimestampDesc(AccessAction action);
}
