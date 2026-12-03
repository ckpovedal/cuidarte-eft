# ZAP Scanning Report

ZAP by [Checkmarx](https://checkmarx.com/).


## Summary of Alerts

| Risk Level | Number of Alerts |
| --- | --- |
| High | 0 |
| Medium | 1 |
| Low | 4 |
| Informational | 3 |




## Insights

| Level | Reason | Site | Description | Statistic |
| --- | --- | --- | --- | --- |
| Medium | Exceeded High | http://host.docker.internal:4445 | Percentage of responses with status code 4xx | 87 % |
| Info | Informational | http://host.docker.internal:4445 | Percentage of responses with status code 2xx | 12 % |
| Info | Informational | http://host.docker.internal:4445 | Percentage of endpoints with content type application/json | 77 % |
| Info | Informational | http://host.docker.internal:4445 | Percentage of endpoints with content type text/html | 22 % |
| Info | Informational | http://host.docker.internal:4445 | Percentage of endpoints with method DELETE | 12 % |
| Info | Informational | http://host.docker.internal:4445 | Percentage of endpoints with method GET | 53 % |
| Info | Informational | http://host.docker.internal:4445 | Percentage of endpoints with method POST | 25 % |
| Info | Informational | http://host.docker.internal:4445 | Percentage of endpoints with method PUT | 8 % |
| Info | Informational | http://host.docker.internal:4445 | Count of total endpoints | 62    |







## Alerts

| Name | Risk Level | Number of Instances |
| --- | --- | --- |
| Cross-Domain Misconfiguration | Medium | Systemic |
| A Server Error response code was returned by the server | Low | 6 |
| Server Leaks Information via "X-Powered-By" HTTP Response Header Field(s) | Low | Systemic |
| Unexpected Content-Type was returned | Low | 14 |
| X-Content-Type-Options Header Missing | Low | Systemic |
| A Client Error response code was returned by the server | Informational | 50 |
| Information Disclosure - Suspicious Comments | Informational | 2 |
| Non-Storable Content | Informational | Systemic |




## Alert Detail



### [ Cross-Domain Misconfiguration ](https://www.zaproxy.org/docs/alerts/10098/)



##### Medium (Medium)

### Description

Web browser data loading may be possible, due to a Cross Origin Resource Sharing (CORS) misconfiguration on the web server.

* URL: http://host.docker.internal:4445/usuarios/10
  * Node Name: `http://host.docker.internal:4445/usuarios/10`
  * Method: `DELETE`
  * Parameter: ``
  * Attack: ``
  * Evidence: `Access-Control-Allow-Origin: *`
  * Other Info: `The CORS misconfiguration on the web server permits cross-domain read requests from arbitrary third party domains, using unauthenticated APIs on this domain. Web browser implementations do not permit arbitrary third parties to read the response from authenticated APIs, however. This reduces the risk somewhat. This misconfiguration could be used by an attacker to access data that is available in an unauthenticated manner, but which uses some other form of security, such as IP address white-listing.`
* URL: http://host.docker.internal:4445/usuarios
  * Node Name: `http://host.docker.internal:4445/usuarios`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `Access-Control-Allow-Origin: *`
  * Other Info: `The CORS misconfiguration on the web server permits cross-domain read requests from arbitrary third party domains, using unauthenticated APIs on this domain. Web browser implementations do not permit arbitrary third parties to read the response from authenticated APIs, however. This reduces the risk somewhat. This misconfiguration could be used by an attacker to access data that is available in an unauthenticated manner, but which uses some other form of security, such as IP address white-listing.`
* URL: http://host.docker.internal:4445/autenticacion/login
  * Node Name: `http://host.docker.internal:4445/autenticacion/login ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `Access-Control-Allow-Origin: *`
  * Other Info: `The CORS misconfiguration on the web server permits cross-domain read requests from arbitrary third party domains, using unauthenticated APIs on this domain. Web browser implementations do not permit arbitrary third parties to read the response from authenticated APIs, however. This reduces the risk somewhat. This misconfiguration could be used by an attacker to access data that is available in an unauthenticated manner, but which uses some other form of security, such as IP address white-listing.`
* URL: http://host.docker.internal:4445/autenticacion/registro
  * Node Name: `http://host.docker.internal:4445/autenticacion/registro ()({nombre_usuario,password,correo,rut})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `Access-Control-Allow-Origin: *`
  * Other Info: `The CORS misconfiguration on the web server permits cross-domain read requests from arbitrary third party domains, using unauthenticated APIs on this domain. Web browser implementations do not permit arbitrary third parties to read the response from authenticated APIs, however. This reduces the risk somewhat. This misconfiguration could be used by an attacker to access data that is available in an unauthenticated manner, but which uses some other form of security, such as IP address white-listing.`
* URL: http://host.docker.internal:4445/usuarios
  * Node Name: `http://host.docker.internal:4445/usuarios ()({nombre_usuario,correo,contrasena_hash,rol_id})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `Access-Control-Allow-Origin: *`
  * Other Info: `The CORS misconfiguration on the web server permits cross-domain read requests from arbitrary third party domains, using unauthenticated APIs on this domain. Web browser implementations do not permit arbitrary third parties to read the response from authenticated APIs, however. This reduces the risk somewhat. This misconfiguration could be used by an attacker to access data that is available in an unauthenticated manner, but which uses some other form of security, such as IP address white-listing.`

Instances: Systemic


### Solution

Ensure that sensitive data is not available in an unauthenticated manner (using IP address white-listing, for instance).
Configure the "Access-Control-Allow-Origin" HTTP header to a more restrictive set of domains, or remove all CORS headers entirely, to allow the web browser to enforce the Same Origin Policy (SOP) in a more restrictive manner.

### Reference


* [ https://vulncat.fortify.com/en/detail?category=HTML5&subcategory=Overly%20Permissive%20CORS%20Policy ](https://vulncat.fortify.com/en/detail?category=HTML5&subcategory=Overly%20Permissive%20CORS%20Policy)


#### CWE Id: [ 264 ](https://cwe.mitre.org/data/definitions/264.html)


#### WASC Id: 14

#### Source ID: 3

### [ A Server Error response code was returned by the server ](https://www.zaproxy.org/docs/alerts/100000/)



##### Low (High)

### Description

A response code of 500 was returned by the server.
This may indicate that the application is failing to handle unexpected input correctly.
Raised by the 'Alert on HTTP Response Code Error' script

* URL: http://host.docker.internal:4445/documentos/examen
  * Node Name: `http://host.docker.internal:4445/documentos/examen`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `500`
  * Other Info: ``
* URL: http://host.docker.internal:4445/documentos/examen/
  * Node Name: `http://host.docker.internal:4445/documentos/examen/`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `500`
  * Other Info: ``
* URL: http://host.docker.internal:4445/examenes/paciente
  * Node Name: `http://host.docker.internal:4445/examenes/paciente`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `500`
  * Other Info: ``
* URL: http://host.docker.internal:4445/examenes/paciente/
  * Node Name: `http://host.docker.internal:4445/examenes/paciente/`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `500`
  * Other Info: ``
* URL: http://host.docker.internal:4445/examenes
  * Node Name: `http://host.docker.internal:4445/examenes ()({tipo_examen_medico_id,paciente_id,diagnosis,tratamiento,observaciones,notas})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `500`
  * Other Info: ``
* URL: http://host.docker.internal:4445/examenes/10
  * Node Name: `http://host.docker.internal:4445/examenes/10 ()({tipo_examen_medico_id,paciente_id,diagnosis,tratamiento,observaciones,notas})`
  * Method: `PUT`
  * Parameter: ``
  * Attack: ``
  * Evidence: `500`
  * Other Info: ``


Instances: 6

### Solution



### Reference



#### CWE Id: [ 388 ](https://cwe.mitre.org/data/definitions/388.html)


#### WASC Id: 20

#### Source ID: 4

### [ Server Leaks Information via "X-Powered-By" HTTP Response Header Field(s) ](https://www.zaproxy.org/docs/alerts/10037/)



##### Low (Medium)

### Description

The web/application server is leaking information via one or more "X-Powered-By" HTTP response headers. Access to such information may facilitate attackers identifying other frameworks/components your web application is reliant upon and the vulnerabilities such components may be subject to.

* URL: http://host.docker.internal:4445/usuarios/10
  * Node Name: `http://host.docker.internal:4445/usuarios/10`
  * Method: `DELETE`
  * Parameter: ``
  * Attack: ``
  * Evidence: `X-Powered-By: Express`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios
  * Node Name: `http://host.docker.internal:4445/usuarios`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `X-Powered-By: Express`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios/10
  * Node Name: `http://host.docker.internal:4445/usuarios/10`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `X-Powered-By: Express`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/login
  * Node Name: `http://host.docker.internal:4445/autenticacion/login ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `X-Powered-By: Express`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios
  * Node Name: `http://host.docker.internal:4445/usuarios ()({nombre_usuario,correo,contrasena_hash,rol_id})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `X-Powered-By: Express`
  * Other Info: ``

Instances: Systemic


### Solution

Ensure that your web server, application server, load balancer, etc. is configured to suppress "X-Powered-By" headers.

### Reference


* [ https://wstg.owasp.org/v4.2/4-Web_Application_Security_Testing/01-Information_Gathering/08-Fingerprint_Web_Application_Framework/ ](https://wstg.owasp.org/v4.2/4-Web_Application_Security_Testing/01-Information_Gathering/08-Fingerprint_Web_Application_Framework/)
* [ https://www.troyhunt.com/shhh-dont-let-your-response-headers/ ](https://www.troyhunt.com/shhh-dont-let-your-response-headers/)


#### CWE Id: [ 497 ](https://cwe.mitre.org/data/definitions/497.html)


#### WASC Id: 13

#### Source ID: 3

### [ Unexpected Content-Type was returned ](https://www.zaproxy.org/docs/alerts/100001/)



##### Low (High)

### Description

A Content-Type of text/html was returned by the server.
This is not one of the types expected to be returned by an API.
Raised by the 'Alert on Unexpected Content Types' script

* URL: http://host.docker.internal:4445/3273878791743682022
  * Node Name: `http://host.docker.internal:4445/3273878791743682022`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion
  * Node Name: `http://host.docker.internal:4445/autenticacion`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/
  * Node Name: `http://host.docker.internal:4445/autenticacion/`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/5958837546233628368
  * Node Name: `http://host.docker.internal:4445/autenticacion/5958837546233628368`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/actuator/health
  * Node Name: `http://host.docker.internal:4445/autenticacion/actuator/health`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/documentos
  * Node Name: `http://host.docker.internal:4445/documentos`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/documentos/
  * Node Name: `http://host.docker.internal:4445/documentos/`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/computeMetadata/v1/
  * Node Name: `http://host.docker.internal:4445/computeMetadata/v1/ ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/latest/meta-data/
  * Node Name: `http://host.docker.internal:4445/latest/meta-data/ ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/metadata/instance
  * Node Name: `http://host.docker.internal:4445/metadata/instance ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/metadata/v1
  * Node Name: `http://host.docker.internal:4445/metadata/v1 ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/opc/v1/instance/
  * Node Name: `http://host.docker.internal:4445/opc/v1/instance/ ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/opc/v2/instance/
  * Node Name: `http://host.docker.internal:4445/opc/v2/instance/ ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``
* URL: http://host.docker.internal:4445/openstack/latest/meta_data.json
  * Node Name: `http://host.docker.internal:4445/openstack/latest/meta_data.json ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `text/html`
  * Other Info: ``


Instances: 14

### Solution



### Reference




#### Source ID: 4

### [ X-Content-Type-Options Header Missing ](https://www.zaproxy.org/docs/alerts/10021/)



##### Low (Medium)

### Description

The Anti-MIME-Sniffing header X-Content-Type-Options was not set to 'nosniff'. This allows older versions of Internet Explorer and Chrome to perform MIME-sniffing on the response body, potentially causing the response body to be interpreted and displayed as a content type other than the declared content type. Current (early 2014) and legacy versions of Firefox will use the declared content type (if one is set), rather than performing MIME-sniffing.

* URL: http://host.docker.internal:4445/examenes/10
  * Node Name: `http://host.docker.internal:4445/examenes/10`
  * Method: `GET`
  * Parameter: `x-content-type-options`
  * Attack: ``
  * Evidence: ``
  * Other Info: `This issue still applies to error type pages (401, 403, 500, etc.) as those pages are often still affected by injection issues, in which case there is still concern for browsers sniffing pages away from their actual content type.
At "High" threshold this scan rule will not alert on client or server error responses.`
* URL: http://host.docker.internal:4445/pacientes
  * Node Name: `http://host.docker.internal:4445/pacientes`
  * Method: `GET`
  * Parameter: `x-content-type-options`
  * Attack: ``
  * Evidence: ``
  * Other Info: `This issue still applies to error type pages (401, 403, 500, etc.) as those pages are often still affected by injection issues, in which case there is still concern for browsers sniffing pages away from their actual content type.
At "High" threshold this scan rule will not alert on client or server error responses.`
* URL: http://host.docker.internal:4445/pacientes/10
  * Node Name: `http://host.docker.internal:4445/pacientes/10`
  * Method: `GET`
  * Parameter: `x-content-type-options`
  * Attack: ``
  * Evidence: ``
  * Other Info: `This issue still applies to error type pages (401, 403, 500, etc.) as those pages are often still affected by injection issues, in which case there is still concern for browsers sniffing pages away from their actual content type.
At "High" threshold this scan rule will not alert on client or server error responses.`
* URL: http://host.docker.internal:4445/examenes
  * Node Name: `http://host.docker.internal:4445/examenes ()({tipo_examen_medico_id,paciente_id,diagnosis,tratamiento,observaciones,notas})`
  * Method: `POST`
  * Parameter: `x-content-type-options`
  * Attack: ``
  * Evidence: ``
  * Other Info: `This issue still applies to error type pages (401, 403, 500, etc.) as those pages are often still affected by injection issues, in which case there is still concern for browsers sniffing pages away from their actual content type.
At "High" threshold this scan rule will not alert on client or server error responses.`
* URL: http://host.docker.internal:4445/examenes/10
  * Node Name: `http://host.docker.internal:4445/examenes/10 ()({tipo_examen_medico_id,paciente_id,diagnosis,tratamiento,observaciones,notas})`
  * Method: `PUT`
  * Parameter: `x-content-type-options`
  * Attack: ``
  * Evidence: ``
  * Other Info: `This issue still applies to error type pages (401, 403, 500, etc.) as those pages are often still affected by injection issues, in which case there is still concern for browsers sniffing pages away from their actual content type.
At "High" threshold this scan rule will not alert on client or server error responses.`

Instances: Systemic


### Solution

Ensure that the application/web server sets the Content-Type header appropriately, and that it sets the X-Content-Type-Options header to 'nosniff' for all web pages.
If possible, ensure that the end user uses a standards-compliant and modern web browser that does not perform MIME-sniffing at all, or that can be directed by the web application/web server to not perform MIME-sniffing.

### Reference


* [ https://learn.microsoft.com/en-us/previous-versions/windows/internet-explorer/ie-developer/compatibility/gg622941(v=vs.85) ](https://learn.microsoft.com/en-us/previous-versions/windows/internet-explorer/ie-developer/compatibility/gg622941(v=vs.85))
* [ https://community.owasp.org/Security_Headers ](https://community.owasp.org/Security_Headers)


#### CWE Id: [ 693 ](https://cwe.mitre.org/data/definitions/693.html)


#### WASC Id: 15

#### Source ID: 3

### [ A Client Error response code was returned by the server ](https://www.zaproxy.org/docs/alerts/100000/)



##### Informational (High)

### Description

A response code of 401 was returned by the server.
This may indicate that the application is failing to handle unexpected input correctly.
Raised by the 'Alert on HTTP Response Code Error' script

* URL: http://host.docker.internal:4445/documentos/10
  * Node Name: `http://host.docker.internal:4445/documentos/10`
  * Method: `DELETE`
  * Parameter: ``
  * Attack: ``
  * Evidence: `403`
  * Other Info: ``
* URL: http://host.docker.internal:4445/documentos/10/
  * Node Name: `http://host.docker.internal:4445/documentos/10/`
  * Method: `DELETE`
  * Parameter: ``
  * Attack: ``
  * Evidence: `403`
  * Other Info: ``
* URL: http://host.docker.internal:4445/examenes/10
  * Node Name: `http://host.docker.internal:4445/examenes/10`
  * Method: `DELETE`
  * Parameter: ``
  * Attack: ``
  * Evidence: `403`
  * Other Info: ``
* URL: http://host.docker.internal:4445/examenes/10/
  * Node Name: `http://host.docker.internal:4445/examenes/10/`
  * Method: `DELETE`
  * Parameter: ``
  * Attack: ``
  * Evidence: `403`
  * Other Info: ``
* URL: http://host.docker.internal:4445/pacientes/10
  * Node Name: `http://host.docker.internal:4445/pacientes/10`
  * Method: `DELETE`
  * Parameter: ``
  * Attack: ``
  * Evidence: `403`
  * Other Info: ``
* URL: http://host.docker.internal:4445/pacientes/10/
  * Node Name: `http://host.docker.internal:4445/pacientes/10/`
  * Method: `DELETE`
  * Parameter: ``
  * Attack: ``
  * Evidence: `403`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios/10
  * Node Name: `http://host.docker.internal:4445/usuarios/10`
  * Method: `DELETE`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios/10/
  * Node Name: `http://host.docker.internal:4445/usuarios/10/`
  * Method: `DELETE`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/3273878791743682022
  * Node Name: `http://host.docker.internal:4445/3273878791743682022`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/auditoria
  * Node Name: `http://host.docker.internal:4445/auditoria`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `403`
  * Other Info: ``
* URL: http://host.docker.internal:4445/auditoria/
  * Node Name: `http://host.docker.internal:4445/auditoria/`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `403`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion
  * Node Name: `http://host.docker.internal:4445/autenticacion`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/
  * Node Name: `http://host.docker.internal:4445/autenticacion/`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/5958837546233628368
  * Node Name: `http://host.docker.internal:4445/autenticacion/5958837546233628368`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/actuator/health
  * Node Name: `http://host.docker.internal:4445/autenticacion/actuator/health`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/documentos
  * Node Name: `http://host.docker.internal:4445/documentos`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/documentos/
  * Node Name: `http://host.docker.internal:4445/documentos/`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/documentos/10
  * Node Name: `http://host.docker.internal:4445/documentos/10`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/documentos/10/
  * Node Name: `http://host.docker.internal:4445/documentos/10/`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/documentos/2771413594237776183
  * Node Name: `http://host.docker.internal:4445/documentos/2771413594237776183`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/examenes/6036511306374047916
  * Node Name: `http://host.docker.internal:4445/examenes/6036511306374047916`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/pacientes/485017984263955814
  * Node Name: `http://host.docker.internal:4445/pacientes/485017984263955814`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/tipo-examen/5977241148941886655
  * Node Name: `http://host.docker.internal:4445/tipo-examen/5977241148941886655`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios
  * Node Name: `http://host.docker.internal:4445/usuarios`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `403`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios/
  * Node Name: `http://host.docker.internal:4445/usuarios/`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `403`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios/10
  * Node Name: `http://host.docker.internal:4445/usuarios/10`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios/10/
  * Node Name: `http://host.docker.internal:4445/usuarios/10/`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios/4744696274212812621
  * Node Name: `http://host.docker.internal:4445/usuarios/4744696274212812621`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/login
  * Node Name: `http://host.docker.internal:4445/autenticacion/login ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/login
  * Node Name: `http://host.docker.internal:4445/autenticacion/login ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `401`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/login/
  * Node Name: `http://host.docker.internal:4445/autenticacion/login/ ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `401`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/registro
  * Node Name: `http://host.docker.internal:4445/autenticacion/registro ()({nombre_usuario,password,correo,rut})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/registro/
  * Node Name: `http://host.docker.internal:4445/autenticacion/registro/ ()({nombre_usuario,password,correo,rut})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/computeMetadata/v1/
  * Node Name: `http://host.docker.internal:4445/computeMetadata/v1/ ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/examenes
  * Node Name: `http://host.docker.internal:4445/examenes ()({tipo_examen_medico_id,paciente_id,diagnosis,tratamiento,observaciones,notas})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/latest/meta-data/
  * Node Name: `http://host.docker.internal:4445/latest/meta-data/ ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/metadata/instance
  * Node Name: `http://host.docker.internal:4445/metadata/instance ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/metadata/v1
  * Node Name: `http://host.docker.internal:4445/metadata/v1 ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/opc/v1/instance/
  * Node Name: `http://host.docker.internal:4445/opc/v1/instance/ ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/opc/v2/instance/
  * Node Name: `http://host.docker.internal:4445/opc/v2/instance/ ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/openstack/latest/meta_data.json
  * Node Name: `http://host.docker.internal:4445/openstack/latest/meta_data.json ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `404`
  * Other Info: ``
* URL: http://host.docker.internal:4445/pacientes
  * Node Name: `http://host.docker.internal:4445/pacientes ()({rut,primer_nombre,apellido_paterno,apellido_materno,fecha_nacimiento,sexo,nacionalidad,estado_civil,email,telefono,direccion,contacto_emergencia_nombre,contacto_emergencia_telefono,contacto_emergencia_relacion,tipo_prevision,tiene_convenio,grupo_sanguineo,alergias,enfermedades_cronicas,discapacidades,observaciones_medicas_generales,usuario_id})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/pacientes/
  * Node Name: `http://host.docker.internal:4445/pacientes/ ()({rut,primer_nombre,apellido_paterno,apellido_materno,fecha_nacimiento,sexo,nacionalidad,estado_civil,email,telefono,direccion,contacto_emergencia_nombre,contacto_emergencia_telefono,contacto_emergencia_relacion,tipo_prevision,tiene_convenio,grupo_sanguineo,alergias,enfermedades_cronicas,discapacidades,observaciones_medicas_generales,usuario_id})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios
  * Node Name: `http://host.docker.internal:4445/usuarios ()({nombre_usuario,correo,contrasena_hash,rol_id})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios/
  * Node Name: `http://host.docker.internal:4445/usuarios/ ()({nombre_usuario,correo,contrasena_hash,rol_id})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/examenes/10
  * Node Name: `http://host.docker.internal:4445/examenes/10 ()({tipo_examen_medico_id,paciente_id,diagnosis,tratamiento,observaciones,notas})`
  * Method: `PUT`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/pacientes/10
  * Node Name: `http://host.docker.internal:4445/pacientes/10 ()({rut,primer_nombre,apellido_paterno,apellido_materno,fecha_nacimiento,sexo,nacionalidad,estado_civil,email,telefono,direccion,contacto_emergencia_nombre,contacto_emergencia_telefono,contacto_emergencia_relacion,tipo_prevision,tiene_convenio,grupo_sanguineo,alergias,enfermedades_cronicas,discapacidades,observaciones_medicas_generales,usuario_id})`
  * Method: `PUT`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/pacientes/10/
  * Node Name: `http://host.docker.internal:4445/pacientes/10/ ()({rut,primer_nombre,apellido_paterno,apellido_materno,fecha_nacimiento,sexo,nacionalidad,estado_civil,email,telefono,direccion,contacto_emergencia_nombre,contacto_emergencia_telefono,contacto_emergencia_relacion,tipo_prevision,tiene_convenio,grupo_sanguineo,alergias,enfermedades_cronicas,discapacidades,observaciones_medicas_generales,usuario_id})`
  * Method: `PUT`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios/10
  * Node Name: `http://host.docker.internal:4445/usuarios/10 ()({nombre_usuario,contrasena_hash,correo,rol_id})`
  * Method: `PUT`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios/10/
  * Node Name: `http://host.docker.internal:4445/usuarios/10/ ()({nombre_usuario,contrasena_hash,correo,rol_id})`
  * Method: `PUT`
  * Parameter: ``
  * Attack: ``
  * Evidence: `400`
  * Other Info: ``


Instances: 50

### Solution



### Reference



#### CWE Id: [ 388 ](https://cwe.mitre.org/data/definitions/388.html)


#### WASC Id: 20

#### Source ID: 4

### [ Information Disclosure - Suspicious Comments ](https://www.zaproxy.org/docs/alerts/10027/)



##### Informational (Medium)

### Description

The response appears to contain suspicious comments which may help an attacker.

* URL: http://host.docker.internal:4445/examenes
  * Node Name: `http://host.docker.internal:4445/examenes`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `ohn Doe') UNION ALL select NULL -- ","created_`
  * Other Info: `The following pattern was used: \bSELECT\b and was detected in likely comment: "<!--","tratamiento":"John Doe","observaciones":"John Doe","notas":"John Doe","created_at":"2026-12-03T15:43:07.328Z","tipo_exame", see evidence field for the suspicious comment/snippet.`
* URL: http://host.docker.internal:4445/examenes/paciente/10
  * Node Name: `http://host.docker.internal:4445/examenes/paciente/10`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `ohn Doe') UNION ALL select NULL -- ","created_`
  * Other Info: `The following pattern was used: \bSELECT\b and was detected in likely comment: "<!--","tratamiento":"John Doe","observaciones":"John Doe","notas":"John Doe","created_at":"2026-12-03T15:43:07.328Z","tipo_exame", see evidence field for the suspicious comment/snippet.`


Instances: 2

### Solution

Remove all comments that return information that may help an attacker and fix any underlying problems they refer to.

### Reference



#### CWE Id: [ 615 ](https://cwe.mitre.org/data/definitions/615.html)


#### WASC Id: 13

#### Source ID: 3

### [ Non-Storable Content ](https://www.zaproxy.org/docs/alerts/10049/)



##### Informational (Medium)

### Description

The response contents are not storable by caching components such as proxy servers. If the response does not contain sensitive, personal or user-specific information, it may benefit from being stored and cached, to improve performance.

* URL: http://host.docker.internal:4445/usuarios/10
  * Node Name: `http://host.docker.internal:4445/usuarios/10`
  * Method: `DELETE`
  * Parameter: ``
  * Attack: ``
  * Evidence: `DELETE `
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios
  * Node Name: `http://host.docker.internal:4445/usuarios`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `authorization:`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios/10
  * Node Name: `http://host.docker.internal:4445/usuarios/10`
  * Method: `GET`
  * Parameter: ``
  * Attack: ``
  * Evidence: `authorization:`
  * Other Info: ``
* URL: http://host.docker.internal:4445/autenticacion/login
  * Node Name: `http://host.docker.internal:4445/autenticacion/login ()({nombre_usuario,password})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `authorization:`
  * Other Info: ``
* URL: http://host.docker.internal:4445/usuarios
  * Node Name: `http://host.docker.internal:4445/usuarios ()({nombre_usuario,correo,contrasena_hash,rol_id})`
  * Method: `POST`
  * Parameter: ``
  * Attack: ``
  * Evidence: `authorization:`
  * Other Info: ``

Instances: Systemic


### Solution

The content may be marked as storable by ensuring that the following conditions are satisfied:
The request method must be understood by the cache and defined as being cacheable ("GET", "HEAD", and "POST" are currently defined as cacheable)
The response status code must be understood by the cache (one of the 1XX, 2XX, 3XX, 4XX, or 5XX response classes are generally understood)
The "no-store" cache directive must not appear in the request or response header fields
For caching by "shared" caches such as "proxy" caches, the "private" response directive must not appear in the response
For caching by "shared" caches such as "proxy" caches, the "Authorization" header field must not appear in the request, unless the response explicitly allows it (using one of the "must-revalidate", "public", or "s-maxage" Cache-Control response directives)
In addition to the conditions above, at least one of the following conditions must also be satisfied by the response:
It must contain an "Expires" header field
It must contain a "max-age" response directive
For "shared" caches such as "proxy" caches, it must contain a "s-maxage" response directive
It must contain a "Cache Control Extension" that allows it to be cached
It must have a status code that is defined as cacheable by default (200, 203, 204, 206, 300, 301, 404, 405, 410, 414, 501).

### Reference


* [ https://datatracker.ietf.org/doc/html/rfc7234 ](https://datatracker.ietf.org/doc/html/rfc7234)
* [ https://datatracker.ietf.org/doc/html/rfc7231 ](https://datatracker.ietf.org/doc/html/rfc7231)
* [ https://www.w3.org/Protocols/rfc2616/rfc2616-sec13.html ](https://www.w3.org/Protocols/rfc2616/rfc2616-sec13.html)


#### CWE Id: [ 524 ](https://cwe.mitre.org/data/definitions/524.html)


#### WASC Id: 13

#### Source ID: 3


