import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import {
  supabase,
  supabaseAdmin
} from '../scripts/client.js';
import {
  getCurrentHour,
  createFutureDate,
} from './testUtils.js'
import { signInTestUser } from './signInTestUser.js';
import { createRental } from './createRentalRequest.js';
import { signUpTestUser } from './signUpTestUser.js';

// テストスイート
describe('rental_requests constraints', () => {
  let userId;
  let pcId;

  beforeAll(async () => {
    // ログイン
    await signUpTestUser();
    const signInData = await signInTestUser();
    userId = signInData.user?.id;

    // テスト用PCを取得
    const { data: pcs } = await supabase
      .from('pcs')
      .select('*')
      .eq('status', 'available')
      .limit(1);

    if (!pcs || pcs.length === 0) {
      throw new Error('利用可能なPCがありません。先にPCデータを挿入してください。');
    }

    pcId = pcs[0].id;
    console.log(`✅ テスト用PC: ${pcs[0].name} (${pcId})`);
  });

  beforeEach(async () => {
    // 各テスト前にユーザーの貸出申請を全削除
    console.log("クリーンアップ");

    await supabaseAdmin
      .from('rental_requests')
      .delete()
      .eq('user_id', userId);
  });

  describe('正常系', () => {
    it('2時間の貸出申請ができる', async () => {
      const startTime = getCurrentHour();
      const endTime = createFutureDate(2);
      const rental = await createRental(userId, pcId, startTime, endTime);

      expect(rental).toBeDefined();
      expect(rental.status).toBe('pending');
      expect(rental.user_id).toBe(userId);
      expect(rental.pc_id).toBe(pcId);
    });

    it('ちょうど1時間の貸出ができる', async () => {
      const startTime = getCurrentHour();
      const endTime = createFutureDate(1);
      const rental = await createRental(userId, pcId, startTime, endTime);

      expect(rental).toBeDefined();
      expect(rental.status).toBe('pending');
    });

    it('ちょうど1週間の貸出ができる', async () => {
      const startTime = getCurrentHour();
      const endTime = new Date(startTime.getTime() + 7 * 24 * 3600000);
      endTime.setMinutes(0, 0, 0);
      const rental = await createRental(userId, pcId, startTime, endTime);

      expect(rental).toBeDefined();
      expect(rental.status).toBe('pending');
    });

    it('3時間の貸出ができる', async () => {
      const startTime = getCurrentHour();
      const endTime = createFutureDate(3);
      const rental = await createRental(userId, pcId, startTime, endTime);

      expect(rental).toBeDefined();
      expect(rental.status).toBe('pending');
    });
  });

  describe('start_time制約', () => {
    it('start_timeが30分の場合はエラー', async () => {
      const startTime = new Date();
      startTime.setMinutes(30, 0, 0);
      const endTime = createFutureDate(2);

      await expect(
        createRental(userId, pcId, startTime, endTime)
      ).rejects.toThrow();
    });

    it('start_timeが30秒の場合はエラー', async () => {
      const startTime = getCurrentHour();
      startTime.setSeconds(30);
      const endTime = createFutureDate(2);

      await expect(
        createRental(userId, pcId, startTime, endTime)
      ).rejects.toThrow();
    });

    it('start_timeが15分45秒の場合はエラー', async () => {
      const startTime = getCurrentHour();
      startTime.setMinutes(15, 45, 0);
      const endTime = createFutureDate(2);

      await expect(
        createRental(userId, pcId, startTime, endTime)
      ).rejects.toThrow();
    });
  });

  describe('end_time制約', () => {
    it('end_timeが45分の場合はエラー', async () => {
      const startTime = getCurrentHour();
      const endTime = createFutureDate(2);
      endTime.setMinutes(45, 0, 0);

      await expect(
        createRental(userId, pcId, startTime, endTime)
      ).rejects.toThrow();
    });

    it('end_timeが10秒の場合はエラー', async () => {
      const startTime = getCurrentHour();
      const endTime = createFutureDate(2);
      endTime.setSeconds(10);

      await expect(
        createRental(userId, pcId, startTime, endTime)
      ).rejects.toThrow();
    });
  });

  describe('時間範囲制約', () => {
    it('end_time < start_timeの場合はエラー', async () => {
      const startTime = getCurrentHour();
      const endTime = new Date(startTime.getTime() - 3600000); // 1時間前
      endTime.setMinutes(0, 0, 0);

      await expect(
        createRental(userId, pcId, startTime, endTime)
      ).rejects.toThrow();
    });

    it('end_time = start_timeの場合はエラー', async () => {
      const startTime = getCurrentHour();
      const endTime = new Date(startTime);

      await expect(
        createRental(userId, pcId, startTime, endTime)
      ).rejects.toThrow();
    });
  });

  describe('期間制約', () => {
    it('30分の貸出はエラー', async () => {
      const startTime = getCurrentHour();
      const endTime = new Date(startTime.getTime() + 1800000); // 30分後
      endTime.setMinutes(0, 0, 0);

      await expect(
        createRental(userId, pcId, startTime, endTime)
      ).rejects.toThrow();
    });

    it('8日間の貸出はエラー', async () => {
      const startTime = getCurrentHour();
      const endTime = new Date(startTime.getTime() + 8 * 24 * 3600000); // 8日後
      endTime.setMinutes(0, 0, 0);

      await expect(
        createRental(userId, pcId, startTime, endTime)
      ).rejects.toThrow();
    });

    it('1週間と1時間の貸出はエラー', async () => {
      const startTime = getCurrentHour();
      const endTime = new Date(startTime.getTime() + 7 * 24 * 3600000 + 3600000); // 7日1時間後
      endTime.setMinutes(0, 0, 0);

      await expect(
        createRental(userId, pcId, startTime, endTime)
      ).rejects.toThrow();
    });
  });

  describe('データ検証', () => {
    it('作成された貸出申請のデータが正しい', async () => {
      const startTime = getCurrentHour();
      const endTime = createFutureDate(2);
      const rental = await createRental(userId, pcId, startTime, endTime);

      expect(rental.id).toBeDefined();
      expect(rental.user_id).toBe(userId);
      expect(rental.pc_id).toBe(pcId);
      expect(rental.status).toBe('pending');
      expect(rental.requested_at).toBeDefined();
      expect(rental.created_at).toBeDefined();
      expect(rental.updated_at).toBeDefined();
      
      // タイムスタンプ系のnullチェック
      expect(rental.checked_out_at).toBeNull();
      expect(rental.returned_at).toBeNull();
      expect(rental.cancelled_at).toBeNull();
    });
  });
});