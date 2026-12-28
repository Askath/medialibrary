import { describe, expect, it } from 'vitest';
import { previewCsv } from './csv-import';
import { newMedia } from '../library/media.model';

describe('CSV import preview', () => {
  it('auto-detects a Goodreads export with escaped quotes, comma and multiline review', () => {
    const rows = previewCsv('\uFEFFBook Id,Title,Author,My Rating,Number of Pages,Exclusive Shelf,My Review,Owned Copies,Year Published,Binding\r\n1,"Book, The First",Author A,5,320,read,"Great ""book""\nSecond line",1,2024,Hardcover\r\n2,Unread,Author B,0,200,to-read,,0,2023,Paperback', 'auto', 'game', []);
    expect(rows[0].draft).toMatchObject({kind:'book',title:'Book, The First',creator:'Author A',rating:5,pages:320,pagesRead:320,status:'completed',owned:true,notes:'Great "book"\nSecond line',year:2024,format:'Hardcover'});
    expect(rows[1].draft).toMatchObject({rating:null,status:'planned',owned:false,pages:200,pagesRead:null});
  });
  it('maps Steam screenshot CSV hours and API playtime minutes', () => {
    const screenshot = previewCsv('Title;Hours Played;Game Length\nFirst;12,5;40\nSecond;2h 30m;', 'steam', 'book', []);
    expect(screenshot[0].draft).toMatchObject({kind:'game',owned:true,hoursPlayed:12.5,gameLengthHours:40,status:'in_progress'});
    expect(screenshot[1].draft).toMatchObject({hoursPlayed:2.5,gameLengthHours:null});
    expect(previewCsv('appid,name,playtime_forever\n42,Game,90', 'auto', 'film', [])[0].draft).toMatchObject({kind:'game',hoursPlayed:1.5,owned:true});
  });
  it('supports TSV mixed-media rows and excludes duplicates without modifying the existing entry', () => {
    const existing = [{...newMedia('book'), id:'1', title:'Existing', createdAt:'', updatedAt:''}];
    const rows = previewCsv('Title\tKind\tStatus\n existing \tbook\tread\nExisting\tgame\tplaying\nNew\tfilm\twatched\nNEW\tfilm\twatched','generic','book',existing);
    expect(rows.map(row => row.duplicate)).toEqual([true,false,false,true]);
    expect(rows[2].draft).toMatchObject({kind:'film',status:'completed'});
  });
  it('reports invalid rows and rejects malformed files', () => {
    const rows = previewCsv('Title,Kind,Pages,PagesRead\nBroken,book,30,31\nGood,book,50,5\n,book,,\nExtra,book,5,1,surplus','generic','book',[]);
    expect(rows.map(row => !!row.error)).toEqual([true,false,true,true]);
    expect(() => previewCsv('Wrong\nTitle','auto','book',[])).toThrow('Title or Name');
    expect(() => previewCsv('Title,Note\nA,"Unclosed','auto','book',[])).toThrow('Invalid CSV');
  });
});
