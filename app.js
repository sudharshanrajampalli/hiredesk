const STORAGE_KEY='hiredesk-persons';
    let people=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');
    let editingId=null;
    const dialog=document.getElementById('personDialog');
    const form=document.getElementById('personForm');

    const escapeHtml=(value='')=>String(value).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
    const formatDate=value=>value?new Date(value+'T00:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}):'—';
    const statusClass=value=>'status-'+String(value).toLowerCase();

    function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(people));render();renderAvailability();renderCalendar();}
    function toast(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2200)}

    function render(){
      const query=document.getElementById('searchInput').value.trim().toLowerCase();
      const filtered=people.filter(p=>[p.name,p.position,p.department,p.email].join(' ').toLowerCase().includes(query));
      document.getElementById('totalCount').textContent=people.length;
      document.getElementById('scheduledCount').textContent=people.filter(p=>p.status==='Scheduled').length;
      document.getElementById('interviewedCount').textContent=people.filter(p=>p.status==='Interviewed'||p.status==='Selected').length;
      document.getElementById('rejectedCount').textContent=people.filter(p=>p.status==='Rejected').length;
      const body=document.getElementById('tableBody');
      if(!filtered.length){body.innerHTML=`<tr><td colspan="18"><div class="empty">No candidate records found. Add a person to begin.</div></td></tr>`;return}
      body.innerHTML=filtered.map(p=>{
        const initials=p.name.split(/\s+/).map(s=>s[0]).join('').slice(0,2).toUpperCase();
        const resume=getResumeLink(p);
        const statusOptions=['Scheduled','Interviewed','Selected','Rejected'].map(status=>`<option value="${status}" ${p.status===status?'selected':''}>${status}</option>`).join('');
        const candidateRemark=[p.workflowRemark,p.remark].filter(v=>v&&v.trim()).join(' / ');
        return `<tr><td><div class="person"><span class="avatar">${escapeHtml(initials)}</span><div><b>${escapeHtml(p.name)}</b><br><small>${escapeHtml(p.candidateId||'No ID')}</small>${p.resumeSummary?`<small class="resume-summary" title="${escapeHtml(p.resumeSummary)}">${escapeHtml(p.resumeSummary)}</small>`:''}</div></div></td><td>${escapeHtml(p.email)}<br><small>${escapeHtml(p.phone||'—')}</small></td><td>${escapeHtml(p.position)}</td><td>${escapeHtml(p.department||'—')}</td><td>${escapeHtml(p.package||'—')}</td><td>${escapeHtml(p.location||'—')}</td><td>${escapeHtml(p.experienceType||'—')}</td><td>${escapeHtml(p.sourced||'—')}</td><td>${escapeHtml(p.screened||'—')}</td><td>${resume?`<a href="${escapeHtml(resume)}" class="resume-link" target="_blank" rel="noopener noreferrer">View resume</a>`:'<span class="resume-empty">No resume</span>'}</td><td>${escapeHtml(p.interviewedStage||'—')}</td><td>${escapeHtml(p.interviewRounds||'—')}</td><td>${escapeHtml(p.outcome||'Pending')}</td><td>${escapeHtml(p.pipelineStatus||'—')}</td><td>${escapeHtml(candidateRemark||'—')}</td><td>${formatDate(p.interviewDate)}${p.interviewTime?` <small>${escapeHtml(p.interviewTime)}</small>`:''}</td><td><select class="status-select ${statusClass(p.status)}" aria-label="Change status for ${escapeHtml(p.name)}" onchange="changePersonStatus('${p.id}',this.value)">${statusOptions}</select></td><td><button class="action" onclick="editPerson('${p.id}')">Edit</button> <button class="action" onclick="deletePerson('${p.id}')">Delete</button>${p.interviewDate?` <button class="action" onclick="openGoogleEvent(people.find(x=>x.id==='${p.id}'))">Google</button> <button class="action" onclick="downloadCalendarFile(people.find(x=>x.id==='${p.id}'))">ICS</button>`:''}</td></tr>`;
      }).join('');
    }

    function renderCalendar(){
      const grid=document.getElementById('calendarGrid');
      document.getElementById('calendarMonth').textContent=calendarDate.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
      const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];let html=weekdays.map(day=>`<div class="calendar-weekday">${day}</div>`).join('');
      const firstDay=new Date(calendarDate.getFullYear(),calendarDate.getMonth(),1);const gridStart=new Date(firstDay);gridStart.setDate(firstDay.getDate()-firstDay.getDay());const today=new Date();
      for(let i=0;i<42;i++){const date=new Date(gridStart);date.setDate(gridStart.getDate()+i);const dateKey=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');const outside=date.getMonth()!==calendarDate.getMonth();const isToday=date.toDateString()===today.toDateString();const interviews=people.filter(p=>p.interviewDate===dateKey);const events=interviews.map(p=>`<div class="calendar-event-row"><button type="button" class="calendar-event" onclick="editPerson('${p.id}')" title="${escapeHtml(p.name)} — ${escapeHtml(p.position)}">${escapeHtml(p.name)}</button><button type="button" class="google-event" onclick="openGoogleEvent(people.find(x=>x.id==='${p.id}'))" title="Add to Google Calendar">G</button></div>`).join('');html+=`<div class="calendar-day${outside?' outside':''}${isToday?' today':''}"><span class="day-number">${date.getDate()}</span>${events}</div>`}
      grid.innerHTML=html;
    }
    let calendarDate=new Date();calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth(),1);
    document.getElementById('previousMonth').addEventListener('click',()=>{calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()-1,1);renderCalendar()});
    document.getElementById('nextMonth').addEventListener('click',()=>{calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()+1,1);renderCalendar()});
    document.getElementById('calendarMonth').addEventListener('click',()=>{const now=new Date();calendarDate=new Date(now.getFullYear(),now.getMonth(),1);renderCalendar()});

    document.getElementById('googleExportBtn').addEventListener('click',()=>{
      const scheduled=people.filter(p=>p.interviewDate);if(!scheduled.length){toast('No interviews scheduled');return}
      const events=scheduled.map(p=>{
        const time=(p.interviewTime||'09:00').slice(0,5).replace(':','');
        const start=p.interviewDate.replaceAll('-','')+'T'+time+'00';
        const end=new Date(`${p.interviewDate}T${p.interviewTime||'09:00'}:00`);end.setHours(end.getHours()+1);
        const endDate=`${end.getFullYear()}${String(end.getMonth()+1).padStart(2,'0')}${String(end.getDate()).padStart(2,'0')}T${String(end.getHours()).padStart(2,'0')}${String(end.getMinutes()).padStart(2,'0')}00`;
        const reminder=Number(p.reminderMinutes||60);
        const memberEmails=(p.requiredEmails||'').split(/[,;\n]/).map(email=>email.trim()).filter(Boolean);
        const attendees=[p.email,...memberEmails].filter(Boolean).map(email=>`ATTENDEE;CN=${email}:MAILTO:${email}`);
        return ['BEGIN:VEVENT',`UID:${p.id}@hiredesk.local`,`DTSTART:${start}`,`DTEND:${endDate}`,`SUMMARY:Interview — ${p.name.replace(/[\r\n]/g,' ')}`,`LOCATION:${(p.meetingLink||'').replace(/[\r\n]/g,' ')}`,`DESCRIPTION:Position: ${p.position||'—'}\\nCandidate: ${p.name}\\nMeeting: ${p.meetingLink||'—'}`,...attendees,'BEGIN:VALARM','ACTION:DISPLAY',`TRIGGER:-PT${reminder}M`,'DESCRIPTION:Interview reminder','END:VALARM','END:VEVENT'].join('\r\n');
      });
      const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//HireDesk//Interview Calendar//EN',...events,'END:VCALENDAR'].join('\r\n');const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='HireDesk-interviews.ics';a.click();URL.revokeObjectURL(url);toast('Google Calendar file downloaded');
    });

    function getResumeLink(p){return p.resumeDataUrl||p.resumeUrl||''}

    function openGoogleEvent(p){
      if(!p||!p.interviewDate){toast('Set an interview date first');return}
      const time=(p.interviewTime||'09:00').slice(0,5);
      const [year,month,day]=p.interviewDate.split('-').map(Number);
      const [hour,minute]=time.split(':').map(Number);
      const start=new Date(year,month-1,day,hour,minute);
      const end=new Date(start.getTime()+60*60*1000);
      const stamp=d=>`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}T${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}00`;
      const reminder=Number(p.reminderMinutes||60);
      const memberEmails=(p.requiredEmails||'').split(/[,;\n]/).map(email=>email.trim()).filter(Boolean);
      const attendees=[p.email,...memberEmails].filter(Boolean).map(email=>`ATTENDEE;CN=${email}:MAILTO:${email}`);
      const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//HireDesk//Interview Calendar//EN','BEGIN:VEVENT',`UID:${p.id}@hiredesk.local`,`DTSTART:${start}`,`DTEND:${end}`,`SUMMARY:Interview — ${p.name.replace(/[\r\n]/g,' ')}`,`LOCATION:${(p.meetingLink||'').replace(/[\r\n]/g,' ')}`,`DESCRIPTION:Position: ${p.position||'—'}\\nCandidate: ${p.name}\\nMeeting: ${p.meetingLink||'—'}`,...attendees,'BEGIN:VALARM','ACTION:DISPLAY',`TRIGGER:-PT${reminder}M`,'DESCRIPTION:Interview reminder','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
      window.open(`https://calendar.google.com/calendar/render?${new URLSearchParams({action:'TEMPLATE',text:`Interview — ${p.name}`,dates:`${stamp(start)}/${stamp(end)}`,details:`Candidate: ${p.name}\nPosition: ${p.position||'—'}\nCandidate email: ${p.email||'—'}\nPhone: ${p.phone||'—'}\nMeeting link: ${p.meetingLink||'—'}\nRequired members: ${memberEmails.join(', ')||'—'}\nReminder: ${reminder===0?'At event time':reminder+' minutes before'}`,location:p.meetingLink||''}).toString()}`,'_blank','noopener,noreferrer');
    }

    function downloadCalendarFile(p){
      if(!p||!p.interviewDate){toast('Set an interview date first');return}
      const time=(p.interviewTime||'09:00').slice(0,5).replace(':','');
      const start=p.interviewDate.replaceAll('-','')+'T'+time+'00';
      const end=new Date(`${p.interviewDate}T${p.interviewTime||'09:00'}:00`);end.setHours(end.getHours()+1);
      const endDate=`${end.getFullYear()}${String(end.getMonth()+1).padStart(2,'0')}${String(end.getDate()).padStart(2,'0')}T${String(end.getHours()).padStart(2,'0')}${String(end.getMinutes()).padStart(2,'0')}00`;
      const reminder=Number(p.reminderMinutes||60);
      const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//HireDesk//Interview Calendar//EN','BEGIN:VEVENT',`UID:${p.id}@hiredesk.local`,`DTSTART:${start}`,`DTEND:${endDate}`,`SUMMARY:Interview — ${p.name.replace(/[\r\n]/g,' ')}`,`DESCRIPTION:Position: ${p.position||'—'}\\nCandidate: ${p.name}`,'BEGIN:VALARM','ACTION:DISPLAY',`TRIGGER:-PT${reminder}M`,'DESCRIPTION:Interview reminder','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
      const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`Interview-${p.name.replace(/[^a-z0-9]+/gi,'-')}.ics`;a.click();URL.revokeObjectURL(url);toast('Calendar reminder file downloaded');
    }
    window.openGoogleEvent=openGoogleEvent;
    window.downloadCalendarFile=downloadCalendarFile;

    function openAdd(){editingId=null;form.reset();document.getElementById('dialogTitle').textContent='Add person';document.getElementById('interviewTime').value='09:00';document.getElementById('reminderMinutes').value='60';dialog.showModal()}
    window.editPerson=function(id){const p=people.find(x=>x.id===id);if(!p)return;editingId=id;document.getElementById('dialogTitle').textContent='Edit person';for(const key of ['name','candidateId','email','phone','position','department','package','location','experienceType','interviewRounds','sourced','screened','interviewedStage','outcome','pipelineStatus','dob','interviewDate','interviewTime','reminderMinutes','meetingLink','requiredEmails','status','manager','address','workflowRemark','remark','resumeSummary'])document.getElementById(key).value=p[key]||'';document.getElementById('resume').value='';dialog.showModal()}
    window.deletePerson=function(id){const p=people.find(x=>x.id===id);if(p&&confirm(`Delete ${p.name}?`)){people=people.filter(x=>x.id!==id);save();toast('Person deleted')}}
    window.changePersonStatus=function(id,status){
      people=people.map(p=>{
        if(p.id!==id)return p;
        const updates={...p,status};
        if(status==='Rejected')updates.outcome='Rejected';
        else if(status==='Selected')updates.outcome='Onboarded';
        else if(status==='Interviewed')updates.interviewedStage='Yes';
        else if(status==='Scheduled')updates.outcome='';
        return updates;
      });
      save();toast(`Status changed to ${status}`);
    }

    function syncWorkflowStatus(){
      const status=document.getElementById('status');
      const outcome=document.getElementById('outcome').value;
      const interviewed=document.getElementById('interviewedStage').value;
      const interviewDate=document.getElementById('interviewDate').value;
      if(outcome==='Rejected')status.value='Rejected';
      else if(outcome==='Onboarded')status.value='Selected';
      else if(interviewed==='Yes')status.value='Interviewed';
      else if(interviewDate)status.value='Scheduled';
    }
    document.getElementById('outcome').addEventListener('change',syncWorkflowStatus);
    document.getElementById('interviewedStage').addEventListener('change',syncWorkflowStatus);
    document.getElementById('interviewDate').addEventListener('change',syncWorkflowStatus);

    form.addEventListener('submit',async event=>{
      event.preventDefault();
      const phone=document.getElementById('phone').value.trim();
      const rounds=document.getElementById('interviewRounds').value;
      if(phone){
        const digits=phone.replace(/\D/g,'');
        if(digits.length<7||digits.length>15){toast('Enter a valid mobile number');document.getElementById('phone').focus();return}
      }
      if(rounds!==''&&Number(rounds)<0){toast('Interview rounds cannot be negative');document.getElementById('interviewRounds').focus();return}
      const data=Object.fromEntries(new FormData(form).entries());delete data.resume;
      if(data.outcome==='Rejected')data.status='Rejected';
      else if(data.outcome==='Onboarded')data.status='Selected';
      else if(data.interviewedStage==='Yes')data.status='Interviewed';
      else if(data.interviewDate)data.status='Scheduled';
      const file=document.getElementById('resume').files[0];
      if(file){if(file.size>5*1024*1024){toast('Resume must be 5 MB or smaller');return}data.resumeName=file.name;data.resumeDataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});}
      else if(editingId){const existing=people.find(p=>p.id===editingId);if(existing?.resumeName)data.resumeName=existing.resumeName;if(existing?.resumeDataUrl)data.resumeDataUrl=existing.resumeDataUrl;if(existing?.resumeUrl)data.resumeUrl=existing.resumeUrl}
      if(editingId)people=people.map(p=>p.id===editingId?{...p,...data}:p);else people.unshift({id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())),...data});
      try{save()}catch(error){toast('Storage limit reached; remove a large resume');return}dialog.close();toast(editingId?'Person updated':'Person added');
    });

    document.getElementById('addBtn').addEventListener('click',openAdd);
    document.getElementById('closeDialog').addEventListener('click',()=>dialog.close());
    document.getElementById('cancelDialog').addEventListener('click',()=>dialog.close());
    const reviewResumeButton=document.getElementById('reviewResumeBtn');
    async function reviewSelectedResume(){
      const button=reviewResumeButton;
      if(button.disabled)return;
      const file=document.getElementById('resume').files[0];
      const existing=editingId&&people.find(person=>person.id===editingId);
      const fileName=file?.name||existing?.resumeName||'';
      if(file&&file.size>5*1024*1024){toast('Resume must be 5 MB or smaller');return}
      const resumeSize=file?.size||(existing?.resumeDataUrl?Math.floor(existing.resumeDataUrl.length*3/4):0);
      if(resumeSize>3*1024*1024){toast('Resume review supports files up to 3 MB');return}
      if(!/\.(pdf|doc|docx|txt)$/i.test(fileName)){toast('Resume review supports PDF, DOC, DOCX, and TXT files');return}
      if(!file&&!existing?.resumeDataUrl){toast('Choose a resume file before requesting a review');return}
      button.disabled=true;button.textContent='Reviewing...';
      try{
        const resumeDataUrl=file?await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Could not read the selected resume'));reader.readAsDataURL(file)}):existing.resumeDataUrl;
        const response=await fetch('/api/resume-summary',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fileName,resumeDataUrl,role:document.getElementById('position').value.trim(),department:document.getElementById('department').value.trim()})});
        const result=await response.json();
        if(!response.ok)throw new Error(result.error||'Resume review failed');
        const fieldMap={name:'name',email:'email',phone:'phone',position:'position',department:'department',package:'package',location:'location',experienceType:'experienceType'};
        let filled=0;
        Object.entries(fieldMap).forEach(([key,id])=>{
          const input=document.getElementById(id);
          const value=result.fields?.[key];
          if(!input.value.trim()&&typeof value==='string'&&value.trim()){input.value=value.trim();filled++}
        });
        const summaryField=document.getElementById('resumeSummary');
        if(!summaryField.value.trim()&&typeof result.summary==='string'){summaryField.value=result.summary}
        toast(`${filled} blank candidate field${filled===1?'':'s'} filled. Review the details and save.`);
      }catch(error){
        const wrongOrigin=window.location.protocol==='file:'||window.location.port!=='8000';
        const message=wrongOrigin
          ?'Open HireDesk from its backend at http://127.0.0.1:8000. Run npm start in the project folder; file:// and Live Server cannot reach the review API.'
          :'Could not connect to the HireDesk review API. Check that npm start is running, then retry.';
        toast(error instanceof TypeError||error.message==='Failed to fetch'?message:error.message||message);
      }
      finally{button.disabled=false;button.textContent='Extract details & summarize'}
    }
    reviewResumeButton.addEventListener('click',reviewSelectedResume);
    document.getElementById('resume').addEventListener('change',event=>{
      if(event.target.files.length)reviewSelectedResume();
    });
    document.getElementById('searchInput').addEventListener('input',render);
    document.getElementById('clearBtn').addEventListener('click',()=>{if(people.length&&confirm('Clear all candidate records?')){people=[];save();toast('All records cleared')}});

    document.getElementById('exportBtn').addEventListener('click',async()=>{
      if(!people.length){toast('No person records to export');return}
      const columns=['Candidate ID','Candidate Name','Email ID','Candidate Mobile Number','Date of Birth','Address','Hiring Role','Department','Package','Location','Experienced / Fresher','Sourced','Screened','Resume','Interviewed','Number of Rounds','Onboarded / Rejected','Pipeline / Hold','Workflow Remark','Candidate Remark','Interview Date','Interview Time','Reminder','Status','Reporting Manager','Meeting Link','Required Member Emails','AI Resume Summary'];
      const rows=[];
      const zip=typeof JSZip!=='undefined'?new JSZip():null;
      const resumeFolder=zip?.folder('Resumes');
      let exported=0;

      for(const p of people){
        let resumeName=p.resumeName||p.resumeUrl&&p.resumeUrl.split('/').pop()||'';
        let safeName='';
        if(p.resumeDataUrl||p.resumeUrl){
          const baseName=(resumeName||`${p.name||'Candidate'}-resume`).replace(/[\\/:*?"<>|]/g,'-');
          safeName=p.candidateId?`${p.candidateId}-${baseName}`:baseName;
          if(zip){
            try{
              if(p.resumeDataUrl){const response=await fetch(p.resumeDataUrl);resumeFolder.file(safeName,await response.blob())}
              else{const response=await fetch(p.resumeUrl);if(response.ok)resumeFolder.file(safeName,await response.arrayBuffer())}
              exported++;
            }catch(error){safeName=''}
          }
        }
        const memberEmails=(p.requiredEmails||'').split(/[,;\n]/).map(email=>email.trim()).filter(Boolean).join(', ');
        rows.push([p.candidateId,p.name,p.email,p.phone,p.dob,p.address,p.position,p.department,p.package,p.location,p.experienceType,p.sourced,p.screened,safeName?'#LINK#'+safeName:(resumeName||''),p.interviewedStage,p.interviewRounds,p.outcome,p.pipelineStatus,p.workflowRemark,p.remark,p.interviewDate,p.interviewTime,p.reminderMinutes,p.status,p.manager,p.meetingLink||'',memberEmails,p.resumeSummary||'']);
      }

      if(zip&&typeof XLSX!=='undefined'){
        const sheetRows=[columns,...rows.map(row=>row.map((value,index)=>index===13&&typeof value==='string'&&value.startsWith('#LINK#')?'':value))];
        const ws=XLSX.utils.aoa_to_sheet(sheetRows);
        const resumeColumnIndex=13;
        rows.forEach((row,index)=>{const resumeValue=row[resumeColumnIndex];if(typeof resumeValue==='string'&&resumeValue.startsWith('#LINK#')){const fileName=resumeValue.slice(6);const cellRef=XLSX.utils.encode_cell({r:index+1,c:resumeColumnIndex});ws[cellRef]={t:'s',v:fileName,l:{Target:`Resumes/${fileName}`,Tooltip:'Open resume file'}}}});
        ws['!cols']=columns.map((column,index)=>({wch:index===13?42:Math.max(column.length+2,16)}));
        const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Candidates');
        zip.file('HireDesk-persons.xlsx',XLSX.write(wb,{bookType:'xlsx',type:'array'}));
        const blob=await zip.generateAsync({type:'blob'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='HireDesk-export.zip';a.click();URL.revokeObjectURL(url);toast(exported?'Excel with clickable resume links downloaded':'Excel downloaded');
        return;
      }

      const escapeCsv=v=>`"${String(v??'').replaceAll('"','""')}"`;
      const csv=[columns,...rows.map(row=>row.map(value=>typeof value==='string'&&value.startsWith('#LINK#')?value.slice(6):value))].map(row=>row.map(escapeCsv).join(',')).join('\r\n');
      const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='HireDesk-persons.csv';a.click();URL.revokeObjectURL(url);toast('Excel-compatible file downloaded');
    });

    const AVAILABILITY_KEY='hiredesk-panel-availability';
    let availability=JSON.parse(localStorage.getItem(AVAILABILITY_KEY)||'[]');

    function renderAvailabilityCandidates(){
      const select=document.getElementById('availabilityCandidate');
      const selected=select.value;
      select.innerHTML='<option value="">Select candidate</option>'+people.map(p=>`<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} — ${escapeHtml(p.position||'Candidate')}</option>`).join('');
      if([...select.options].some(option=>option.value===selected))select.value=selected;
    }

    function renderAvailability(){
      renderAvailabilityCandidates();
      const list=document.getElementById('availabilityList');
      if(!availability.length){list.innerHTML='<div class="availability-empty">No panel availability added yet</div>';return}
      availability.sort((a,b)=>`${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
      list.innerHTML=availability.map(a=>{
        const candidate=people.find(p=>p.id===a.candidateId);
        return `<div class="availability-item"><div><b>${escapeHtml(a.member)}</b><small>${escapeHtml(a.email)}</small></div><div><b>${escapeHtml(candidate?.name||'Candidate')}</b><small>${escapeHtml(candidate?.position||'Interview candidate')}</small></div><div><b>${formatDate(a.date)}</b><small>${escapeHtml(a.start)}–${escapeHtml(a.end)}</small></div><div class="availability-actions"><button class="action" type="button" onclick="scheduleAvailability('${a.id}')">Schedule & email</button><button class="action" type="button" onclick="deleteAvailability('${a.id}')">Remove</button></div></div>`;
      }).join('');
    }

    function saveAvailability(){localStorage.setItem(AVAILABILITY_KEY,JSON.stringify(availability));renderAvailability()}
    function toast(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2200)}

    document.getElementById('availabilityForm').addEventListener('submit',event=>{
      event.preventDefault();
      const candidateId=document.getElementById('availabilityCandidate').value;
      const member=document.getElementById('availabilityMember').value.trim();
      const email=document.getElementById('availabilityEmail').value.trim();
      const date=document.getElementById('availabilityDate').value;
      const start=document.getElementById('availabilityStart').value;
      const end=document.getElementById('availabilityEnd').value;
      if(!candidateId){toast('Select a candidate');return}if(end<=start){toast('End time must be after start time');return}
      availability.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),candidateId,member,email,date,start,end});
      localStorage.setItem(AVAILABILITY_KEY,JSON.stringify(availability));event.target.reset();document.getElementById('availabilityStart').value='09:00';document.getElementById('availabilityEnd').value='17:00';renderAvailability();toast('Panel availability added');
    });

    window.deleteAvailability=function(id){availability=availability.filter(a=>a.id!==id);localStorage.setItem(AVAILABILITY_KEY,JSON.stringify(availability));renderAvailability();toast('Availability removed')}

    window.scheduleAvailability=function(id){
      const slot=availability.find(a=>a.id===id);if(!slot)return;
      const candidate=people.find(p=>p.id===slot.candidateId);if(!candidate){toast('Candidate not found');return}
      candidate.interviewDate=slot.date;candidate.interviewTime=slot.start;candidate.status='Scheduled';
      const members=(candidate.requiredEmails||'').split(/[,;\n]/).map(email=>email.trim()).filter(Boolean);if(!members.includes(slot.email))members.push(slot.email);candidate.requiredEmails=members.join(', ');
      save();
      const recipients=[candidate.email,...members].filter(Boolean).join(',');
      const subject=`Interview scheduled — ${candidate.name}`;
      const body=`Hello,\n\nAn interview is scheduled with ${candidate.name}.\n\nPosition: ${candidate.position||'—'}\nDate: ${formatDate(slot.date)}\nTime: ${slot.start}–${slot.end}\nMeeting link: ${candidate.meetingLink||'To be shared'}\n\nPlease confirm your attendance.`;
      window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipients)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,'_blank','noopener,noreferrer');
      toast('Meeting scheduled and Gmail opened');
    }

    document.getElementById('todayLabel').textContent=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    renderCalendar();
    render();
    renderAvailability();
