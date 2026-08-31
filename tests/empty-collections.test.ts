import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToString} from 'react-dom/server';
import {getStoredCalendarEvents,CALENDAR_STORAGE_KEY} from '../src/data/initialCalendar';
import {getStoredQuotes,QuotesSlider,QUOTES_STORAGE_KEY} from '../src/components/QuotesSlider';
import {loadSiteSettingsFromStorage,SETTINGS_STORAGE_KEY} from '../src/utils/storage';
import {DEFAULT_SITE_SETTINGS} from '../src/data/defaultSettings';
import {migrateGroupList} from '../src/utils/groupUtils';
import {getStoredMatchResults,CHESS_RESULTS_STORAGE_KEY} from '../src/utils/chessLeaderboard';
import {LanguageProvider} from '../src/context/LanguageContext';

test('explicit empty collections stay empty and quote rendering does not crash',()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const values=new Map([[CALENDAR_STORAGE_KEY,'[]'],[QUOTES_STORAGE_KEY,'[]'],[CHESS_RESULTS_STORAGE_KEY,'[]'],[SETTINGS_STORAGE_KEY,JSON.stringify({homePhotos:[]})]]);
  let writes=0;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>values.get(key)??null,setItem:()=>{writes++;},removeItem:()=>{writes++;}}});
  try {
    assert.deepEqual(getStoredCalendarEvents(),[]);
    assert.deepEqual(getStoredQuotes(),[]);
    assert.deepEqual(getStoredMatchResults(),[]);
    assert.deepEqual(loadSiteSettingsFromStorage(DEFAULT_SITE_SETTINGS).homePhotos,[]);
    assert.equal(renderToString(React.createElement(LanguageProvider,null,React.createElement(QuotesSlider))), '');
    assert.equal(writes,0);
  } finally {
    if(previous) Object.defineProperty(globalThis,'localStorage',previous);
    else Reflect.deleteProperty(globalThis,'localStorage');
  }
});
test('group normalization does not resurrect deleted default groups',()=>{
  assert.deepEqual(migrateGroupList([]),[]);
  assert.deepEqual(migrateGroupList(['g9','G09']),['G09']);
});
