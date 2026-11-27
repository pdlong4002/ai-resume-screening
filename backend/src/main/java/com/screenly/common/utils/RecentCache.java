package com.screenly.common.utils;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Bộ nhớ đệm nhỏ trong RAM: giữ tối đa {@code maxEntries} mục dùng gần nhất, mỗi mục sống {@code ttl}. An toàn đa luồng.
 * shortcut: mất khi khởi động lại và không chia sẻ giữa nhiều instance; chuyển sang Redis nếu chạy nhiều máy.
 */
public class RecentCache<V> {

    private record Entry<V>(V value, Instant expiresAt) {
    }

    private final Duration ttl;
    private final Map<String, Entry<V>> map;

    public RecentCache(int maxEntries, Duration ttl) {
        this.ttl = ttl;
        this.map = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, Entry<V>> eldest) {
                return size() > maxEntries;
            }
        };
    }

    public synchronized V get(String key) {
        Entry<V> e = map.get(key);
        if (e == null) return null;
        if (Instant.now().isAfter(e.expiresAt())) {
            map.remove(key);
            return null;
        }
        return e.value();
    }

    public synchronized void put(String key, V value) {
        map.put(key, new Entry<>(value, Instant.now().plus(ttl)));
    }
}
