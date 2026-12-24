        const eyes=[-.09,.09].map(dx=>bind('Head',.101+dx,.328,.404));
        const brow=[-.10,.10].map(dx=>bind('Head',.101+dx,.372,.387));
        const feet=soles.map(q=>[...project(new T.Vector3(q.x,-.95,q.z)),q.y+.95]);
        marks.push({n,eyes,brow,feet,coords,expression:expression.slice(0,2)});
