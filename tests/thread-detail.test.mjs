import {test} from 'node:test';
import assert from 'node:assert/strict';
import {threadDetail} from '../app/lib/mail/thread-detail.ts';
test("Inbox accepts flat threads with engagement and legacy nested replies", () => {
  const thread = {id:"123",email:"example@example.org",unread:true,status:"open"};
  const messages = [{text:"Hello"}, {status:"fetching"}, {html:"<p>Reply</p>"}];
  const res = threadDetail({...thread,messages,person:{engagement:{level:"active",sent30d:4}},firstSend:null});
  assert.equal(res.thread.id,thread.id);
  assert.equal(res.person.engagement,"active");
  assert.deepEqual(res.messages,messages);
  assert.deepEqual(threadDetail({thread,messages}),{thread,messages,person:null});
  assert.throws(()=>threadDetail({}));
});
